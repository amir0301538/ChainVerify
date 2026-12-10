/**
 * One-off verification helper for CORS registration + admin existence.
 * Prints no passwords/secrets.
 */
import '../config/load-env';
import * as fs from 'fs';
import * as path from 'path';
import mongoose from 'mongoose';

function looksBcrypt(hash: unknown): boolean {
  return typeof hash === 'string' && hash.startsWith('$2');
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log(JSON.stringify({ ok: false, error: 'MONGODB_URI missing' }));
    process.exit(2);
  }
  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DATABASE || 'chainverify',
  });
  const users = mongoose.connection.collection('users');

  const emailPath = path.join(
    __dirname,
    '..',
    '..',
    '..',
    'scripts',
    '.pids',
    'last-cors-test-email.txt',
  );
  const email = fs.readFileSync(emailPath, 'utf8').trim().toLowerCase();
  const u = await users.findOne({ email });
  const hash = u?.passwordHash ? String(u.passwordHash) : '';

  console.log(
    JSON.stringify(
      {
        registeredUser: {
          found: Boolean(u),
          email: u?.email ?? null,
          role: u?.role ?? null,
          accountStatus: u?.accountStatus ?? null,
          passwordHashPresent: Boolean(hash),
          passwordLooksBcrypt: looksBcrypt(hash),
          passwordHashPrefix: hash ? hash.slice(0, 4) : null,
          hasPlaintextPasswordField: u ? Object.prototype.hasOwnProperty.call(u, 'password') : null,
        },
      },
      null,
      2,
    ),
  );

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@chainverify.local').toLowerCase();
  const admin = await users.findOne({ email: adminEmail });
  const adminCount = await users.countDocuments({ role: 'ADMIN' });

  console.log(
    JSON.stringify(
      {
        administrator: {
          exists: Boolean(admin),
          email: admin?.email ?? null,
          role: admin?.role ?? null,
          accountStatus: admin?.accountStatus ?? null,
          walletLinked: Boolean(admin?.walletAddress),
          passwordHashPresent: Boolean(admin?.passwordHash),
          passwordLooksBcrypt: looksBcrypt(admin?.passwordHash),
          adminCount,
        },
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(JSON.stringify({ ok: false, error: String(err.message || err) }));
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
