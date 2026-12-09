import { api } from './client';
import type {
  AccountStatus,
  AuthResponse,
  ContractCallInfo,
  HistoryEvent,
  Product,
  Transfer,
  User,
  VerificationResult,
} from '../types';

export const authApi = {
  register: (body: {
    name: string;
    email: string;
    password: string;
    requestedRole: string;
  }) => api.post<AuthResponse>('/auth/register', body).then((r) => r.data),
  login: (body: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', body).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
};

export const walletsApi = {
  challenge: () =>
    api
      .post<{ challengeId: string; message: string; expiresAt: string }>(
        '/wallets/challenge',
      )
      .then((r) => r.data),
  verify: (body: { walletAddress: string; signature: string }) =>
    api
      .post<{ walletAddress: string; accountStatus: string }>('/wallets/verify', body)
      .then((r) => r.data),
};

export interface DirectoryItem {
  id: string;
  name: string;
  email: string;
  role: string;
  accountStatus: string;
  walletAddress: string | null;
  eligible: boolean;
}

export const participantsApi = {
  directory: (params?: {
    role?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) =>
    api
      .get<{
        page: number;
        limit: number;
        total: number;
        items: DirectoryItem[];
      }>('/participants/directory', { params })
      .then((r) => r.data),
  list: (status?: AccountStatus) =>
    api
      .get<User[]>('/participants', { params: status ? { status } : undefined })
      .then((r) => r.data),
  get: (id: string) => api.get<User>(`/participants/${id}`).then((r) => r.data),

  approve: (id: string) =>
    api
      .post<{ user: User; nextStep: ContractCallInfo }>(`/participants/${id}/approve`)
      .then((r) => r.data),
  reject: (id: string, reason?: string) =>
    api
      .post<User>(`/participants/${id}/reject`, { reason })
      .then((r) => r.data),
  confirmOnChain: (id: string, body: { txHash: string; adminWallet: string }) =>
    api
      .post<{ idempotent: boolean; user: User }>(
        `/participants/${id}/confirm-onchain`,
        body,
      )
      .then((r) => r.data),
};

export const productsApi = {
  create: (body: {
    productName: string;
    manufacturer: string;
    batchNumber: string;
    manufacturingDate: string;
    productDescription: string;
  }) =>
    api
      .post<{ product: Product; blockchain: ContractCallInfo }>('/products', body)
      .then((r) => r.data),
  list: () => api.get<Product[]>('/products').then((r) => r.data),
  get: (id: string) => api.get<Product>(`/products/${id}`).then((r) => r.data),
  history: (id: string) =>
    api
      .get<{
        publicProductId: string;
        onChainProductId: string;
        registrationStatus: string;
        timeline: HistoryEvent[];
      }>(`/products/${id}/history`)
      .then((r) => r.data),
  verify: (id: string) =>
    api
      .get<{
        result: VerificationResult;
        publicProductId: string;
        metadata?: Product['metadata'];
        metadataHash?: string;
        currentOwnerWallet?: string;
        manufacturerWallet?: string;
        history?: HistoryEvent[];
        registrationStatus?: string;
        storedMetadataHash?: string;
        onChainMetadataHash?: string;
      }>(`/products/${id}/verify`)
      .then((r) => r.data),
  confirmRegistration: (id: string, txHash: string) =>
    api
      .post<{ idempotent: boolean; product: Product }>(
        `/products/${id}/confirm-registration`,
        { txHash },
      )
      .then((r) => r.data),
};

export const transfersApi = {
  initiate: (productId: string, recipientUserId: string) =>
    api
      .post<{ transfer: Transfer; blockchain: ContractCallInfo }>(
        `/products/${productId}/transfers`,
        { recipientUserId },
      )
      .then((r) => r.data),
  list: (productId: string) =>
    api.get<Transfer[]>(`/products/${productId}/transfers`).then((r) => r.data),
  confirmInitiation: (transferId: string, txHash: string) =>
    api
      .post<{
        idempotent: boolean;
        transfer: Transfer;
        receiveBlockchain?: ContractCallInfo;
      }>(`/transfers/${transferId}/confirm-initiation`, { txHash })
      .then((r) => r.data),
  confirmReceipt: (transferId: string, txHash: string) =>
    api
      .post<{ idempotent: boolean; transfer: Transfer; product: Product }>(
        `/transfers/${transferId}/confirm-receipt`,
        { txHash },
      )
      .then((r) => r.data),
};

export const blockchainTxApi = {
  list: (params?: {
    q?: string;
    type?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) =>
    api
      .get<{
        page: number;
        limit: number;
        total: number;
        items: Array<{
          id: string;
          txHash: string;
          type: string;
          sender: string;
          contractAddress: string;
          chainId: number;
          blockNumber: number;
          status: string;
          product?: { publicProductId?: string } | null;
          transfer?: { publicProductId?: string; status?: string } | null;
          createdAt?: string;
        }>;
      }>('/blockchain-transactions', { params })
      .then((r) => r.data),
};

export const healthApi = {

  ready: () =>
    api
      .get<{
        ready: boolean;
        database: { ping: string };
        blockchain: {
          ok: boolean;
          chainId?: number;
          contractAddress?: string;
        };
      }>('/health/ready')
      .then((r) => r.data),
  blockchain: () =>
    api
      .get<{
        ok: boolean;
        chainId?: number;
        contractAddress?: string;
        configuredChainId?: number;
      }>('/health/blockchain')
      .then((r) => r.data),
};
