/**
 * Create / reset local ADMIN user (password hashed). Never logs the password.
 * Usage: npx ts-node src/scripts/seed-admin.ts
 * Env: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME (optional)
 */
import '../config/load-env';
import * as bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { AccountStatus, ParticipantRole } from '../common/enums';

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(JSON.stringify({ ok: false, error: 'MONGODB_URI missing' }));
    process.exit(2);
  }
  const email = (process.env.ADMIN_EMAIL || 'admin@chainverify.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin!234';
  const name = process.env.ADMIN_NAME || 'ChainVerify Admin';
  const wallet = process.env.BLOCKCHAIN_ADMIN_ADDRESS?.toLowerCase() || null;

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DATABASE || 'chainverify',
  });
  const users = mongoose.connection.collection('users');
  const passwordHash = await bcrypt.hash(password, 12);
  await users.updateOne(
    { email },
    {
      $set: {
        name,
        email,
        passwordHash,
        requestedRole: ParticipantRole.ADMIN,
        role: ParticipantRole.ADMIN,
        accountStatus: AccountStatus.ACTIVE,
        walletAddress: wallet,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );
  console.log(
    JSON.stringify({
      ok: true,
      email,
      role: 'ADMIN',
      walletLinked: Boolean(wallet),
      note: 'Password set from ADMIN_PASSWORD or default; not printed',
    }),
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
