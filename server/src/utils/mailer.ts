import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface ResetEmailPayload {
  to: string;
  name: string;
  resetUrl: string;
}

/**
 * Email sender abstraction ready for nodemailer in production.
 * In development/test, logs the reset URL to the server console.
 */
export async function sendPasswordResetEmail(payload: ResetEmailPayload): Promise<void> {
  if (env.NODE_ENV === 'production') {
    // Production hook: plug in nodemailer transporter here using SMTP env vars
    logger.info({ to: payload.to }, 'Password reset email queued');
    return;
  }

  logger.info(
    { to: payload.to, resetUrl: payload.resetUrl },
    `[DEV PASSWORD RESET] Reset link for ${payload.to}: ${payload.resetUrl}`
  );
  if (env.NODE_ENV === 'development') {
    console.info(`\n[Prep Scrapbook] Password reset link for ${payload.to}:\n${payload.resetUrl}\n`);
  }
}
