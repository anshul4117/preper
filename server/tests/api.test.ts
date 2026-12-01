import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Configure test env before importing app modules
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-characters';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-characters';
process.env.ADMIN_EMAIL = 'admin@test.dev';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { createApp } = await import('../src/app.js');
const { clearRoadmapCache, ensureSeededRoadmap } = await import('../src/services/roadmapService.js');
const { PasswordResetModel } = await import('../src/models/PasswordReset.js');
const { ProgressModel } = await import('../src/models/Progress.js');
const { UserModel } = await import('../src/models/User.js');
const { generateRandomToken, sha256 } = await import('../src/utils/crypto.js');

let mongod: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  clearRoadmapCache();
  const collections = await mongoose.connection.db!.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
  await ensureSeededRoadmap();
});

async function registerUser(name: string, email: string, password = 'Password123!') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return res;
}

describe('Prep Scrapbook API', () => {
  it('1. serves roadmap with ETag and returns 304 on matching If-None-Match', async () => {
    const res1 = await request(app).get('/api/roadmap');
    expect(res1.status).toBe(200);
    expect(res1.body.version).toBe(1);
    expect(res1.body.tracks).toHaveLength(2);
    const etag = res1.headers.etag;
    expect(etag).toBeTruthy();

    const res2 = await request(app).get('/api/roadmap').set('If-None-Match', etag);
    expect(res2.status).toBe(304);
  });

  it('2. validates registration input, prevents duplicates, and assigns admin via ADMIN_EMAIL', async () => {
    const bad = await registerUser('A', 'not-an-email', 'short');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const ok = await registerUser('Alice', 'alice@test.dev');
    expect(ok.status).toBe(201);
    expect(ok.body.accessToken).toBeTruthy();
    expect(ok.body.user.role).toBe('user');
    expect(ok.headers['set-cookie']?.[0]).toContain('ps_refresh_token=');

    const dup = await registerUser('Alice 2', 'alice@test.dev');
    expect(dup.status).toBe(409);

    const admin = await registerUser('Admin', 'admin@test.dev');
    expect(admin.status).toBe(201);
    expect(admin.body.user.role).toBe('admin');
  });

  it('3. locks account temporarily after 5 failed login attempts', async () => {
    await registerUser('Bob', 'bob@test.dev', 'SecretPass99');

    for (let i = 0; i < 5; i++) {
      const fail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'bob@test.dev', password: 'WrongPassword' });
      expect(fail.status).toBe(401);
    }

    const locked = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@test.dev', password: 'SecretPass99' });
    expect(locked.status).toBe(423);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  it('4. enforces CSRF custom header on refresh and rotates refresh tokens', async () => {
    const reg = await registerUser('Carol', 'carol@test.dev');
    const cookie1 = reg.headers['set-cookie'][0];

    const noCsrf = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie1);
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_HEADER_REQUIRED');

    const refreshed = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie1)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();
    const cookie2 = refreshed.headers['set-cookie'][0];
    expect(cookie2).not.toBe(cookie1);
  });

  it('5. detects refresh token reuse and revokes the entire token family', async () => {
    const reg = await registerUser('Dan', 'dan@test.dev');
    const cookie1 = reg.headers['set-cookie'][0];

    // Normal rotation: cookie1 -> cookie2
    const r1 = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie1)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(r1.status).toBe(200);
    const cookie2 = r1.headers['set-cookie'][0];

    // Attacker replays old cookie1 -> detected & family revoked
    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie1)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    // Legitimate cookie2 from same family is now also revoked
    const blocked = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie2)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(blocked.status).toBe(401);
  });

  it('6. supports logout and logout-all-devices', async () => {
    await registerUser('Eve', 'eve@test.dev', 'StrongPass1');

    const loginA = await request(app)
      .post('/api/auth/login')
      .send({ email: 'eve@test.dev', password: 'StrongPass1' });
    const loginB = await request(app)
      .post('/api/auth/login')
      .send({ email: 'eve@test.dev', password: 'StrongPass1' });

    const cookieA = loginA.headers['set-cookie'][0];
    const cookieB = loginB.headers['set-cookie'][0];

    const outAll = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${loginA.body.accessToken}`);
    expect(outAll.status).toBe(200);

    const refreshA = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookieA)
      .set('X-Requested-With', 'XMLHttpRequest');
    const refreshB = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookieB)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(refreshA.status).toBe(401);
    expect(refreshB.status).toBe(401);
  });

  it('7. supports forgot-password and one-time reset-password token', async () => {
    const reg = await registerUser('Frank', 'frank@test.dev', 'OldPassword1');
    const userId = reg.body.user.id;

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'frank@test.dev' });
    expect(forgotRes.status).toBe(200);

    // Create a deterministic token for verification
    const rawToken = generateRandomToken(32);
    await PasswordResetModel.create({
      userId,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      usedAt: null,
    });

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawToken, password: 'NewPassword99' });
    expect(resetRes.status).toBe(200);

    // Reusing the same reset token must fail
    const reuseRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawToken, password: 'AnotherPass99' });
    expect(reuseRes.status).toBe(400);

    const loginNew = await request(app)
      .post('/api/auth/login')
      .send({ email: 'frank@test.dev', password: 'NewPassword99' });
    expect(loginNew.status).toBe(200);
  });

  it('8. enforces strict user isolation on progress, profile, and dashboard', async () => {
    const userA = await registerUser('User A', 'usera@test.dev');
    const userB = await registerUser('User B', 'userb@test.dev');

    const roadmapRes = await request(app).get('/api/roadmap');
    const firstItemId = roadmapRes.body.tracks[0].phases[0].groups[0].items[0].id;

    // Unauthenticated access blocked
    const unauth = await request(app).get('/api/progress');
    expect(unauth.status).toBe(401);

    // User A ticks an item and saves a note (even if body tries passing userId, token scopes it)
    await request(app)
      .patch('/api/progress/items')
      .set('Authorization', `Bearer ${userA.body.accessToken}`)
      .send({
        userId: userB.body.user.id,
        updates: [{ itemId: firstItemId, done: true }],
      });

    await request(app)
      .patch('/api/progress/phase/b-phase-0')
      .set('Authorization', `Bearer ${userA.body.accessToken}`)
      .send({ note: 'User A secret note' });

    // User B sees 0 done items and no note from User A
    const progB = await request(app)
      .get('/api/progress')
      .set('Authorization', `Bearer ${userB.body.accessToken}`);
    expect(progB.status).toBe(200);
    expect(Object.keys(progB.body.done)).toHaveLength(0);
    expect(progB.body.notes['b-phase-0']).toBeUndefined();

    const dashB = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${userB.body.accessToken}`);
    expect(dashB.status).toBe(200);
    expect(dashB.body.overall.done).toBe(0);
  });

  it('9. batches item ticks/unticks, auto-completes phases, and updates DSA solved/notes', async () => {
    const reg = await registerUser('Grace', 'grace@test.dev');
    const token = reg.body.accessToken;

    const roadmapRes = await request(app).get('/api/roadmap');
    const phase0 = roadmapRes.body.tracks[0].phases[0];
    const phase0ItemIds: string[] = phase0.groups.flatMap((g: { items: { id: string }[] }) =>
      g.items.map((i) => i.id)
    );

    // Tick all items in Phase 0
    const tickAll = await request(app)
      .patch('/api/progress/items')
      .set('Authorization', `Bearer ${token}`)
      .send({
        updates: phase0ItemIds.map((itemId) => ({ itemId, done: true })),
      });
    expect(tickAll.status).toBe(200);
    expect(tickAll.body.phaseCompletedAt['b-phase-0']).toBeTruthy();

    // Update DSA solved and notes
    const phasePatch = await request(app)
      .patch('/api/progress/phase/a-s1')
      .set('Authorization', `Bearer ${token}`)
      .send({ dsaSolved: 14, note: 'Practiced sliding window' });
    expect(phasePatch.status).toBe(200);

    // Untick one item in Phase 0 -> clears phaseCompletedAt
    const untick = await request(app)
      .patch('/api/progress/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ updates: [{ itemId: phase0ItemIds[0], done: false }] });
    expect(untick.status).toBe(200);
    expect(untick.body.phaseCompletedAt['b-phase-0']).toBeNull();

    const prog = await request(app)
      .get('/api/progress')
      .set('Authorization', `Bearer ${token}`);
    expect(prog.body.dsaSolved['a-s1']).toBe(14);
    expect(prog.body.notes['a-s1']).toBe('Practiced sliding window');
    expect(prog.body.done[phase0ItemIds[0]]).toBeUndefined();
  });

  it('10. returns precomputed dashboard stats, streak, and Next Up MUST items', async () => {
    const reg = await registerUser('Henry', 'henry@test.dev');
    const token = reg.body.accessToken;

    const roadmapRes = await request(app).get('/api/roadmap');
    const firstItem = roadmapRes.body.tracks[0].phases[0].groups[0].items[0];
    const secondItem = roadmapRes.body.tracks[0].phases[0].groups[0].items[1];

    await request(app)
      .patch('/api/progress/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ updates: [{ itemId: firstItem.id, done: true }] });

    const dash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dash.status).toBe(200);
    expect(dash.body.overall.done).toBe(1);
    expect(dash.body.currentStreak).toBeGreaterThanOrEqual(1);
    expect(dash.body.itemsThisWeek).toBeGreaterThanOrEqual(1);
    expect(dash.body.heatmap).toHaveLength(84);
    expect(dash.body.nextUp).toHaveLength(5);
    expect(dash.body.nextUp[0].itemId).toBe(secondItem.id);
  });

  it('11. supports profile updates, JSON export/import, and complete account deletion', async () => {
    const reg = await registerUser('Ivy', 'ivy@test.dev');
    const token = reg.body.accessToken;
    const userId = reg.body.user.id;

    const patch = await request(app)
      .patch('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        college: 'NIT Trichy',
        graduationYear: 2027,
        targetRole: 'Backend',
        targetCompanies: ['Stripe', 'Atlassian'],
        companyType: 'Product',
        interviewDate: '2027-01-15',
        dailyGoalHours: 5,
      });
    expect(patch.status).toBe(200);
    expect(patch.body.user.profile.college).toBe('NIT Trichy');
    expect(patch.body.user.profile.targetCompanies).toEqual(['Stripe', 'Atlassian']);

    const exp = await request(app)
      .get('/api/profile/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exp.status).toBe(200);
    expect(exp.body.user.email).toBe('ivy@test.dev');

    const del = await request(app)
      .delete('/api/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);

    const userStillExists = await UserModel.findById(userId);
    const progStillExists = await ProgressModel.findOne({ userId });
    expect(userStillExists).toBeNull();
    expect(progStillExists).toBeNull();
  });

  it('12. gates /api/admin routes to admin role only and versions roadmap updates', async () => {
    const normal = await registerUser('Normal', 'normal@test.dev');
    const admin = await registerUser('Admin', 'admin@test.dev');

    const forbidden = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${normal.body.accessToken}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const stats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.body.accessToken}`);
    expect(stats.status).toBe(200);
    expect(stats.body.totalUsers).toBe(2);
    expect(stats.body.mostSkippedTopics).toHaveLength(10);

    const roadmapRes = await request(app)
      .get('/api/admin/roadmap')
      .set('Authorization', `Bearer ${admin.body.accessToken}`);
    const tracks = roadmapRes.body.tracks;
    tracks[0].phases[0].title = 'Phase 0: Setup & Foundations (v2)';

    const updateRes = await request(app)
      .put('/api/admin/roadmap')
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .send({ tracks });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.version).toBe(2);

    const publicRoadmap = await request(app).get('/api/roadmap');
    expect(publicRoadmap.body.version).toBe(2);
    expect(publicRoadmap.body.tracks[0].phases[0].title).toBe('Phase 0: Setup & Foundations (v2)');
  });
});
