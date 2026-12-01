import argon2 from 'argon2';
import { SEED_ROADMAP_TRACKS } from '@prep-scrapbook/shared';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { ProgressModel } from './models/Progress.js';
import { RoadmapTemplateModel } from './models/RoadmapTemplate.js';
import { UserModel } from './models/User.js';

async function seed() {
  await connectDB();

  // Idempotent roadmap seed
  const existingTemplate = await RoadmapTemplateModel.findOne({ isActive: true })
    .sort({ version: -1 })
    .lean();

  const version = existingTemplate?.version ?? 1;

  if (!existingTemplate) {
    await RoadmapTemplateModel.create({
      version: 1,
      isActive: true,
      tracks: SEED_ROADMAP_TRACKS,
    });
    logger.info('Seeded RoadmapTemplate v1');
  } else {
    logger.info({ version }, 'Active RoadmapTemplate already exists (skipping)');
  }

  // Idempotent first-admin seed/promotion if ADMIN_EMAIL is configured
  if (env.adminEmail) {
    const adminUser = await UserModel.findOne({ email: env.adminEmail });
    if (adminUser) {
      if (adminUser.role !== 'admin') {
        adminUser.role = 'admin';
        await adminUser.save();
        logger.info({ email: env.adminEmail }, 'Promoted existing user to admin');
      }
    } else {
      const initialPassword = process.env.ADMIN_PASSWORD || 'AdminPrep123!';
      const passwordHash = await argon2.hash(initialPassword, { type: argon2.argon2id });
      const created = await UserModel.create({
        name: 'Scrapbook Admin',
        email: env.adminEmail,
        passwordHash,
        role: 'admin',
      });
      await ProgressModel.create({
        userId: created._id,
        templateVersion: version,
      });
      logger.info({ email: env.adminEmail }, 'Created initial admin user');
    }
  }

  await disconnectDB();
}

seed().catch((err) => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
