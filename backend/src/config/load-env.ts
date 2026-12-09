import { config as loadDotenv } from 'dotenv';
import * as dns from 'dns';
import * as fs from 'fs';
import * as path from 'path';

// Windows/Node often fails mongodb+srv querySrv via local resolver (ECONNREFUSED).
// Prefer public resolvers so SRV/TXT lookups succeed when the network allows them.
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore — non-fatal
}


function stripQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function loadKeyFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      if (trimmed.startsWith('mongodb') && !process.env.MONGODB_URI) {
        process.env.MONGODB_URI = stripQuotes(trimmed);
      }
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    const value = stripQuotes(trimmed.slice(eq + 1).trim());
    if (!process.env[key]) process.env[key] = value;
  }
}

const backendDir = path.resolve(__dirname, '..', '..');
const rootDir = path.resolve(backendDir, '..');

loadDotenv({ path: path.join(backendDir, '.env') });
loadDotenv({ path: path.join(rootDir, '.env') });
loadKeyFile(path.join(rootDir, 'atlas-credentials.env'));
