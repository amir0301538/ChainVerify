/**
 * Development-only idempotent demo accounts (NOT on-chain registered products).
 * Does not print passwords. Uses DEMO_PASSWORD env or a local default.
 */
import '../config/load-env';
import * as bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { AccountStatus, ParticipantRole } from '../common/enums';

const accounts = [
  {
    email: 'demo.manufacturer@chainverify.local',
    name: 'Demo Manufacturer',
    role: ParticipantRole.MANUFACTURER,
  },
  {
    email: 'demo.distributor@chainverify.local',
    name: 'Demo Distributor',
    role: ParticipantRole.DISTRIBUTOR,
  },
  {
    email: 'demo.retailer@chainverify.local',
    name: 'Demo Retailer',
    role: ParticipantRole.RETAILER,
  },
];

async function main() {
  if ((process.env.NODE_ENV || '').toLowerCase() === 'production') {
    console.error(JSON.stringify({ ok: false, error: 'Refusing to seed in production' }));
    process.exit(2);
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(JSON.stringify({ ok: false, error: 'MONGODB_URI missing' }));
    process.exit(2);
  }
  const password = process.env.DEMO_PASSWORD || 'DemoPass!23456';
  const passwordHash = await bcrypt.hash(password, 12);

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DATABASE || 'chainverify',
  });
  const users = mongoose.connection.collection('users');

  for (const a of accounts) {
    await users.updateOne(
      { email: a.email },
      {
        $set: {
          name: a.name,
          email: a.email,
          passwordHash,
          requestedRole: a.role,
          role: a.role,
          // Pending until wallet link + admin + on-chain — do not fake ACTIVE/on-chain
          accountStatus: AccountStatus.PENDING_APPROVAL,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          walletAddress: null,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
  }

  console.log(
    JSON.stringify({
      ok: true,
      seeded: accounts.map((a) => a.email),
      note: 'Accounts PENDING_APPROVAL; link wallets + admin approve + on-chain authorize. Password from DEMO_PASSWORD (not printed).',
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
