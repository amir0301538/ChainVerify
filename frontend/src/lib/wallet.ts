import { BrowserProvider, Contract, getAddress } from 'ethers';
import type { Eip1193Provider } from 'ethers';

import { config } from '../config';
import abiJson from '../abi/SupplyChain.json';

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
    };
  }
}

export function hasMetaMask(): boolean {
  return Boolean(window.ethereum?.isMetaMask || window.ethereum);
}

/** Case-insensitive equality for EIP-55 / lowercase addresses. */
export function addressesMatch(
  a?: string | null,
  b?: string | null,
): boolean {
  if (!a || !b) return false;
  return a.toLowerCase() === b.toLowerCase();
}

/** Checksum when possible; otherwise return the raw string. */
export function getAddressSafe(address: string): string {
  try {
    return getAddress(address);
  } catch {
    return address;
  }
}

export async function getBrowserProvider() {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed');
  }
  return new BrowserProvider(window.ethereum);
}

export async function connectWallet(): Promise<{
  address: string;
  chainId: number;
}> {
  const provider = await getBrowserProvider();
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const network = await provider.getNetwork();
  return {
    address: getAddress(await signer.getAddress()),
    chainId: Number(network.chainId),
  };
}

export async function getNetworkState() {
  const provider = await getBrowserProvider();
  const network = await provider.getNetwork();
  const accounts = (await provider.send('eth_accounts', [])) as string[];
  return {
    chainId: Number(network.chainId),
    address: accounts[0] ? getAddress(accounts[0]) : null,
  };
}

export async function switchToLocalNetwork() {
  if (!window.ethereum) throw new Error('MetaMask is not installed');
  const hexChainId = `0x${config.chainId.toString(16)}`;
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: hexChainId }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: hexChainId,
            chainName: config.networkName,
            rpcUrls: [config.rpcUrl],
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          },
        ],
      });
      return;
    }
    throw err;
  }
}

export async function assertCorrectNetwork() {
  const { chainId } = await getNetworkState();
  if (chainId !== config.chainId) {
    throw new Error(
      `Wrong network (chainId ${chainId}). Switch to ${config.networkName} (${config.chainId}).`,
    );
  }
}

export async function getSignerAddress() {
  const provider = await getBrowserProvider();
  const signer = await provider.getSigner();
  return getAddress(await signer.getAddress());
}

export async function signMessage(message: string) {
  const provider = await getBrowserProvider();
  const signer = await provider.getSigner();
  return signer.signMessage(message);
}

export async function getSupplyChainContract(contractAddress: string) {
  await assertCorrectNetwork();
  const provider = await getBrowserProvider();
  const signer = await provider.getSigner();
  return new Contract(contractAddress, abiJson.abi, signer);
}

export function txErrorMessage(err: unknown): string {
  const e = err as {
    code?: number | string;
    shortMessage?: string;
    reason?: string;
    message?: string;
  };
  if (e?.code === 4001 || e?.code === 'ACTION_REJECTED') {
    return 'You rejected the MetaMask request.';
  }
  if (e?.shortMessage) return e.shortMessage;
  if (e?.reason) return e.reason;
  if (e?.message?.includes('insufficient funds')) {
    return 'Insufficient test ETH on the local network.';
  }
  return e?.message || 'Transaction failed';
}

export async function sendContractTx(
  contractAddress: string,
  method: string,
  args: unknown[],
): Promise<{ hash: string }> {
  const contract = await getSupplyChainContract(contractAddress);
  const fn = contract.getFunction(method);
  const tx = await fn(...args);
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) {
    throw new Error('On-chain transaction failed');
  }
  return { hash: receipt.hash as string };
}
