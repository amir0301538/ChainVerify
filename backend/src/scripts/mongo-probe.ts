/**
 * Real MongoDB Atlas ping + temp write/read probe.
 * Loads D:\ChainVerify\.env or atlas-credentials.env — never invents success.
 *
 * Usage: npx ts-node -r dotenv/config src/scripts/mongo-probe.ts
 */
import * as dns from 'dns';
import { MongoClient } from 'mongodb';
import * as fs from 'fs';
import * as path from 'path';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore
}


function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      // bare URI line
      if (trimmed.startsWith('mongodb')) {
        process.env.MONGODB_URI = process.env.MONGODB_URI || trimmed.replace(/^["']|["']$/g, '');
      }
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    // Later files overwrite earlier ones (atlas-credentials should win over stale .env).
    process.env[key] = value;
  }
}

async function main() {
  const root = path.resolve(__dirname, '..', '..', '..');
  loadEnvFile(path.join(root, '.env'));
  loadEnvFile(path.join(root, 'backend', '.env'));
  // Prefer dedicated Atlas credential file when present
  loadEnvFile(path.join(root, 'atlas-credentials.env'));


  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DATABASE?.trim() || 'chainverify';

  if (!uri) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          blocker: 'MONGODB_URI missing',
          steps: [
            'Create Atlas cluster / database user',
            'Network Access: allow this machine IP (or 0.0.0.0/0 for temporary lab only)',
            'Copy SRV URI into D:\\ChainVerify\\.env as MONGODB_URI=...',
            'Set MONGODB_DATABASE=chainverify',
          ],
        },
        null,
        2,
      ),
    );
    process.exitCode = 2;
    return;
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
    const db = client.db(dbName);
    const ping = await db.admin().ping();
    const col = db.collection('_phase1_probe');
    const doc = {
      _id: `phase1-${Date.now()}`,
      purpose: 'chainverify-phase1-probe',
      at: new Date(),
    };
    await col.insertOne(doc as never);
    const read = await col.findOne({ _id: doc._id } as never);
    await col.deleteOne({ _id: doc._id } as never);

    console.log(
      JSON.stringify(
        {
          ok: true,
          ping,
          dbName,
          wroteId: doc._id,
          readBack: Boolean(read),
          deleted: true,
        },
        null,
        2,
      ),
    );
  } catch (err) {
    console.log(
      JSON.stringify(
        {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
          hint: 'Check Atlas username/password, SRV URI, and Network Access IP allowlist',
        },
        null,
        2,
      ),
    );
    process.exitCode = 1;
  } finally {
    await client.close().catch(() => undefined);
  }
}

main();
