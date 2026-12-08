import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseArgs } from 'node:util';
import { STAFF_ROLES, StaffRole } from '../auth/auth.types';
import { StaffAuthService } from '../staff/staff-auth.service';

const USAGE = `Usage: npm run staff:invite -- --email <e-posta> --name "<Ad Soyad>" --role <${STAFF_ROLES.join('|')}>

Creates a staff account (or resets an existing one's password and authenticator) and prints a
one-time enrolment token. Hand it to the person over a trusted channel; it expires in 72 hours.
The panel's own user management will replace this script for day-to-day use.`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { email: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' }, help: { type: 'boolean' } },
  });
  if (values.help || !values.email || !values.name || !values.role) {
    process.stdout.write(`${USAGE}\n`);
    process.exitCode = values.help ? 0 : 2;
    return;
  }
  const role = values.role.toUpperCase();
  if (!(STAFF_ROLES as readonly string[]).includes(role)) {
    process.stderr.write(`Unknown role "${values.role}".\n${USAGE}\n`);
    process.exitCode = 2;
    return;
  }

  // Loaded only now: importing AppModule validates the environment, which --help must not need.
  const { AppModule } = await import('../app.module');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['warn', 'error'] });
  try {
    const invitation = await app
      .get(StaffAuthService)
      .invite({ email: values.email, fullName: values.name, role: role as StaffRole }, { actorId: null, ip: null, userAgent: 'cli:staff-invite' });
    process.stdout.write(
      [
        invitation.created ? 'Staff account created.' : 'Existing staff account reset; its sessions were ended.',
        `E-mail:     ${invitation.email}`,
        `Role:       ${invitation.role}`,
        `Expires at: ${invitation.expiresAt.toISOString()}`,
        `Enrolment token (shown once): ${invitation.enrollToken}`,
        '',
      ].join('\n'),
    );
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 1;
});
