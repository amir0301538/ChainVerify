import deployment from './abi/deployment.json';

export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000/api/v1',
  appUrl: import.meta.env.VITE_APP_URL || 'http://127.0.0.1:5173',
  chainId: Number(import.meta.env.VITE_CHAIN_ID || deployment.chainId || 31337),
  rpcUrl: import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8545',
  networkName: import.meta.env.VITE_NETWORK_NAME || 'ChainVerify Local',
  contractAddress:
    import.meta.env.VITE_CONTRACT_ADDRESS || deployment.address || '',
};

export function verifyUrl(publicProductId: string) {
  return `${config.appUrl.replace(/\/$/, '')}/verify/${encodeURIComponent(publicProductId)}`;
}
