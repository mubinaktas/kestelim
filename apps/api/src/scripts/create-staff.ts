import './disable-jobs';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import type { Role } from '../auth/auth.types';
import { ApiError } from '../common/api-error';
import { StaffAuthService } from '../staff-auth/staff-auth.service';

/**
 * Creates a panel account (bootstrap the first SUPER_ADMIN; later accounts come from the panel).
 *
 *   STAFF_EMAIL=… STAFF_NAME="Ad Soyad" STAFF_ROLE=SUPER_ADMIN STAFF_PASSWORD=… [STAFF_UNIT_IDS=id1,id2] \
 *     npm run staff:create -w apps/api
 *
 * The password is read from the environment, never from argv (shell history / ps). TOTP is set
 * up by the person at first login.
 */
async function main(): Promise<void> {
  const { STAFF_EMAIL, STAFF_NAME, STAFF_ROLE, STAFF_PASSWORD, STAFF_UNIT_IDS } = process.env;
  if (!STAFF_EMAIL || !STAFF_NAME || !STAFF_ROLE || !STAFF_PASSWORD) {
    throw new Error('STAFF_EMAIL, STAFF_NAME, STAFF_ROLE and STAFF_PASSWORD are required');
  }
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const { userId } = await app.get(StaffAuthService).createStaff({
      email: STAFF_EMAIL,
      fullName: STAFF_NAME,
      role: STAFF_ROLE as Role,
      password: STAFF_PASSWORD,
      unitIds: (STAFF_UNIT_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    });
    process.stdout.write(`Staff account created: ${userId} (${STAFF_ROLE}). TOTP is set up at first login.\n`);
  } catch (err) {
    if (err instanceof ApiError) throw new Error(`${err.code} ${JSON.stringify(err.details ?? {})}`, { cause: err });
    throw err;
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
