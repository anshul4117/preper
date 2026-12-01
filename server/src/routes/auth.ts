import crypto from 'node:crypto';
import { CookieOptions, Router } from 'express';
import argon2 from 'argon2';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@prep-scrapbook/shared';
import { env } from '../config/env.js';
import { requireAuth, requireCsrfHeader } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { PasswordResetModel } from '../models/PasswordReset.js';
import { ProgressModel } from '../models/Progress.js';
import { RefreshTokenModel } from '../models/RefreshToken.js';
import { toPublicUser, UserModel } from '../models/User.js';
import { getActiveRoadmap } from '../services/roadmapService.js';
import {
  generateRandomToken,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

export const authRouter = Router();

export const REFRESH_COOKIE_NAME = 'ps_refresh_token';
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

export function getRefreshCookieClearOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SAME_SITE === 'none' || env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/auth',
  };
}

function getRefreshCookieOptions(): CookieOptions {
  return {
    ...getRefreshCookieClearOptions(),
    maxAge: REFRESH_TTL_MS,
  };
}

async function issueSessionTokens(
  userId: string,
  role: 'user' | 'admin',
  email: string,
  familyId?: string
): Promise<{ accessToken: string; refreshToken: string; familyId: string }> {
  const tokenFamilyId = familyId ?? crypto.randomUUID();
  const jti = generateRandomToken(16);

  const accessToken = signAccessToken({ sub: userId, role, email });
  const refreshToken = signRefreshToken({ sub: userId, familyId: tokenFamilyId, jti });

  await RefreshTokenModel.create({
    userId,
    familyId: tokenFamilyId,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    revokedAt: null,
  });

  return { accessToken, refreshToken, familyId: tokenFamilyId };
}

authRouter.get('/config', (_req, res) => {
  res.json({
    googleEnabled: env.googleEnabled,
  });
});

authRouter.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const existing = await UserModel.findOne({ email: input.email }).select('_id').lean();
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });

    const role = env.adminEmail && input.email === env.adminEmail ? 'admin' : 'user';
    const user = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role,
    });

    const roadmap = await getActiveRoadmap();
    await ProgressModel.create({
      userId: user._id,
      templateVersion: roadmap.dto.version,
    });

    const { accessToken, refreshToken } = await issueSessionTokens(
      String(user._id),
      user.role,
      user.email
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res.status(201).json({
      accessToken,
      user: toPublicUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await UserModel.findOne({ email: input.email });

    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      throw new AppError(
        423,
        'ACCOUNT_LOCKED',
        `Too many failed login attempts. Try again in ${minutesLeft} minute(s).`
      );
    }

    const valid = await argon2.verify(user.passwordHash, input.password);
    if (!valid) {
      const nextFails = (user.failedLogins || 0) + 1;
      if (nextFails >= MAX_FAILED_LOGINS) {
        user.failedLogins = 0;
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      } else {
        user.failedLogins = nextFails;
      }
      await user.save();
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    let dirty = false;
    if (user.failedLogins > 0 || user.lockUntil) {
      user.failedLogins = 0;
      user.lockUntil = null;
      dirty = true;
    }
    if (env.adminEmail && user.email === env.adminEmail && user.role !== 'admin') {
      user.role = 'admin';
      dirty = true;
    }
    if (dirty) {
      await user.save();
    }

    const { accessToken, refreshToken } = await issueSessionTokens(
      String(user._id),
      user.role,
      user.email
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res.json({
      accessToken,
      user: toPublicUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', authRateLimiter, requireCsrfHeader, async (req, res, next) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawToken) {
      throw new AppError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing');
    }

    let payload;
    try {
      payload = verifyRefreshToken(rawToken);
    } catch {
      res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
    }

    const tokenHash = sha256(rawToken);
    const tokenDoc = await RefreshTokenModel.findOne({ tokenHash });

    if (!tokenDoc || tokenDoc.expiresAt.getTime() <= Date.now()) {
      res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
    }

    // Reuse detection: if this rotated token was already revoked, revoke the entire family!
    if (tokenDoc.revokedAt !== null) {
      await RefreshTokenModel.updateMany(
        { familyId: tokenDoc.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
      throw new AppError(
        401,
        'TOKEN_REUSE_DETECTED',
        'Session compromised or expired. Please sign in again.'
      );
    }

    const user = await UserModel.findById(payload.sub);
    if (!user) {
      res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
      throw new AppError(401, 'USER_NOT_FOUND', 'Account no longer exists');
    }

    // Rotate: revoke current token and issue a fresh one in the same family
    tokenDoc.revokedAt = new Date();
    await tokenDoc.save();

    const { accessToken, refreshToken } = await issueSessionTokens(
      String(user._id),
      user.role,
      user.email,
      tokenDoc.familyId
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res.json({
      accessToken,
      user: toPublicUser(user),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (rawToken) {
      await RefreshTokenModel.updateOne(
        { tokenHash: sha256(rawToken), revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout-all', requireAuth, async (req, res, next) => {
  try {
    await RefreshTokenModel.updateMany(
      { userId: req.user!.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await UserModel.findOne({ email }).select('_id name email').lean();

    if (user) {
      const rawResetToken = generateRandomToken(32);
      await PasswordResetModel.create({
        userId: user._id,
        tokenHash: sha256(rawResetToken),
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
        usedAt: null,
      });

      const baseOrigin = env.allowedOrigins[0] || 'http://localhost:5173';
      const resetUrl = `${baseOrigin}/reset-password/${rawResetToken}`;
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    }

    res.json({
      message: 'If an account exists for that email, a password reset link has been generated.',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const tokenHash = sha256(token);

    const resetDoc = await PasswordResetModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!resetDoc) {
      throw new AppError(400, 'INVALID_RESET_TOKEN', 'Reset link is invalid or has expired');
    }

    const user = await UserModel.findById(resetDoc.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    resetDoc.usedAt = new Date();
    await resetDoc.save();

    user.passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    user.failedLogins = 0;
    user.lockUntil = null;
    await user.save();

    // Revoke all existing sessions on password reset
    await RefreshTokenModel.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

// Optional Google OAuth entrypoint (only active when GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET are set)
authRouter.get('/google', (_req, res, next) => {
  if (!env.googleEnabled) {
    next(new AppError(404, 'OAUTH_NOT_CONFIGURED', 'Google OAuth is not configured'));
    return;
  }
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

authRouter.get('/google/callback', async (req, res, next) => {
  try {
    if (!env.googleEnabled) {
      throw new AppError(404, 'OAUTH_NOT_CONFIGURED', 'Google OAuth is not configured');
    }
    const code = String(req.query.code || '');
    if (!code) {
      throw new AppError(400, 'OAUTH_FAILED', 'Missing authorization code');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      throw new AppError(401, 'OAUTH_FAILED', 'Google token exchange failed');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!userInfoRes.ok) {
      throw new AppError(401, 'OAUTH_FAILED', 'Failed to fetch Google user profile');
    }

    const profile = (await userInfoRes.json()) as {
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    if (!profile.email || !profile.email_verified) {
      throw new AppError(401, 'OAUTH_FAILED', 'Verified Google email required');
    }

    const email = profile.email.toLowerCase();
    let user = await UserModel.findOne({ email });
    if (!user) {
      const randomPasswordHash = await argon2.hash(generateRandomToken(32), {
        type: argon2.argon2id,
      });
      const role = env.adminEmail && email === env.adminEmail ? 'admin' : 'user';
      user = await UserModel.create({
        name: profile.name || email.split('@')[0],
        email,
        passwordHash: randomPasswordHash,
        role,
      });
      const roadmap = await getActiveRoadmap();
      await ProgressModel.create({ userId: user._id, templateVersion: roadmap.dto.version });
    }

    const { refreshToken } = await issueSessionTokens(String(user._id), user.role, user.email);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

    const clientUrl = env.allowedOrigins[0] || 'http://localhost:5173';
    res.redirect(`${clientUrl}/dashboard`);
  } catch (err) {
    next(err);
  }
});
