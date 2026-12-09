/**
 * Local Phase-2 smoke: API + Hardhat accounts (NOT backend signing).
 * Uses Hardhat well-known keys only against localhost:8545.
 */
import '../config/load-env';
import { Contract, JsonRpcProvider, Wallet, getAddress } from 'ethers';
import * as fs from 'fs';
import mongoose from 'mongoose';
import * as path from 'path';


const API = process.env.API_BASE || 'http://127.0.0.1:3000/api/v1';
// Hardhat #0 admin, #1 manufacturer, #2 distributor
const KEYS = [
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
];

async function api(method: string, urlPath: string, body?: unknown, token?: string) {
  const res = await fetch(`${API}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  if (!res.ok) {
    throw new Error(`${method} ${urlPath} -> ${res.status} ${text}`);
  }
  return json as Record<string, unknown>;
}

async function main() {
  const abiPath = path.join(__dirname, '..', 'blockchain', 'abi', 'SupplyChain.json');
  const depPath = path.join(__dirname, '..', 'blockchain', 'abi', 'deployment.json');
  const { abi } = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
  const dep = JSON.parse(fs.readFileSync(depPath, 'utf8'));
  const provider = new JsonRpcProvider(
    process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545',
    Number(process.env.BLOCKCHAIN_CHAIN_ID || 31337),
  );
  const admin = new Wallet(KEYS[0], provider);
  const manufacturer = new Wallet(KEYS[1], provider);
  const distributor = new Wallet(KEYS[2], provider);
  const contract = new Contract(dep.address, abi, provider);

  // Ensure admin wallet linked in DB seed matches Hardhat #0
  console.log('admin', admin.address);

  // Free Hardhat test wallets from prior smoke runs (local only)
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DATABASE || 'chainverify',
    });
    const wallets = [
      manufacturer.address.toLowerCase(),
      distributor.address.toLowerCase(),
    ];
    await mongoose.connection.collection('users').deleteMany({
      email: { $regex: /@(example\.com)$/i },
      walletAddress: { $in: wallets },
    });
    await mongoose.connection.collection('users').updateMany(
      { walletAddress: { $in: wallets }, role: { $ne: 'ADMIN' } },
      { $set: { walletAddress: null } },
    );
    await mongoose.disconnect();
  }

  // Register manufacturer via API
  const email = `mfg-${Date.now()}@example.com`;

  const reg = await api('POST', '/auth/register', {
    name: 'Smoke Manufacturer',
    email,
    password: 'password123',
    requestedRole: 'MANUFACTURER',
  });
  const mfgToken = String(reg.accessToken);

  const challenge = await api('POST', '/wallets/challenge', undefined, mfgToken);
  const signature = await manufacturer.signMessage(String(challenge.message));
  await api(
    'POST',
    '/wallets/verify',
    { walletAddress: manufacturer.address, signature },
    mfgToken,
  );

  // Admin login
  const adminLogin = await api('POST', '/auth/login', {
    email: process.env.ADMIN_EMAIL || 'admin@chainverify.local',
    password: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin!234',
  });
  const adminToken = String(adminLogin.accessToken);
  const mfgUserId = String((reg.user as { id: string }).id);

  await api('POST', `/participants/${mfgUserId}/approve`, {}, adminToken);
  const authTx = await (contract.connect(admin) as Contract).authorizeParticipant(
    manufacturer.address,
    2,
  );
  const authReceipt = await authTx.wait();
  await api(
    'POST',
    `/participants/${mfgUserId}/confirm-onchain`,
    { txHash: authReceipt.hash, adminWallet: admin.address },
    adminToken,
  );

  // Register distributor similarly
  const dEmail = `dist-${Date.now()}@example.com`;
  const dReg = await api('POST', '/auth/register', {
    name: 'Smoke Distributor',
    email: dEmail,
    password: 'password123',
    requestedRole: 'DISTRIBUTOR',
  });
  const dToken = String(dReg.accessToken);
  const dChallenge = await api('POST', '/wallets/challenge', undefined, dToken);
  const dSig = await distributor.signMessage(String(dChallenge.message));
  await api(
    'POST',
    '/wallets/verify',
    { walletAddress: distributor.address, signature: dSig },
    dToken,
  );
  const dUserId = String((dReg.user as { id: string }).id);
  await api('POST', `/participants/${dUserId}/approve`, {}, adminToken);
  const dAuthTx = await (contract.connect(admin) as Contract).authorizeParticipant(
    distributor.address,
    3,
  );
  const dAuthReceipt = await dAuthTx.wait();
  await api(
    'POST',
    `/participants/${dUserId}/confirm-onchain`,
    { txHash: dAuthReceipt.hash, adminWallet: admin.address },
    adminToken,
  );

  // Product
  const created = await api(
    'POST',
    '/products',
    {
      productName: 'Smoke Oil',
      manufacturer: 'Acme',
      batchNumber: 'B1',
      manufacturingDate: '2026-01-01',
      productDescription: 'test',
    },
    mfgToken,
  );
  const product = created.product as {
    publicProductId: string;
    onChainProductId: string;
    metadataHash: string;
  };
  const bc = created.blockchain as { args: { productId: string; metadataHash: string } };
  const regTx = await (contract.connect(manufacturer) as Contract).registerProduct(
    bc.args.productId,
    bc.args.metadataHash,
  );
  const regReceipt = await regTx.wait();
  await api(
    'POST',
    `/products/${product.publicProductId}/confirm-registration`,
    { txHash: regReceipt.hash },
    mfgToken,
  );

  const verify = await api('GET', `/products/${product.publicProductId}/verify`);
  if (verify.result !== 'AUTHENTIC') {
    throw new Error(`verify failed: ${JSON.stringify(verify)}`);
  }

  const transfer = await api(
    'POST',
    `/products/${product.publicProductId}/transfers`,
    { recipientUserId: dUserId },
    mfgToken,
  );
  const t = transfer.transfer as { _id: string };
  const tBc = transfer.blockchain as { args: { productId: string; newOwner: string } };
  const initTx = await (contract.connect(manufacturer) as Contract).transferProduct(
    tBc.args.productId,
    getAddress(tBc.args.newOwner),
  );
  const initReceipt = await initTx.wait();
  await api(
    'POST',
    `/transfers/${t._id}/confirm-initiation`,
    { txHash: initReceipt.hash },
    mfgToken,
  );
  const recvTx = await (contract.connect(distributor) as Contract).receiveProduct(
    tBc.args.productId,
  );
  const recvReceipt = await recvTx.wait();
  await api(
    'POST',
    `/transfers/${t._id}/confirm-receipt`,
    { txHash: recvReceipt.hash },
    dToken,
  );

  const history = await api('GET', `/products/${product.publicProductId}/history`, undefined, mfgToken);
  console.log(
    JSON.stringify(
      {
        ok: true,
        publicProductId: product.publicProductId,
        verify: verify.result,
        historyEvents: (history.timeline as unknown[])?.length ?? 0,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: String(err.message || err) }));
  process.exit(1);
});
