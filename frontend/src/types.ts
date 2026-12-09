export type ParticipantRole =
  | 'ADMIN'
  | 'MANUFACTURER'
  | 'DISTRIBUTOR'
  | 'RETAILER';

export type AccountStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED_PENDING_CHAIN'
  | 'ACTIVE'
  | 'REJECTED'
  | 'SUSPENDED';

export type ProductRegistrationStatus =
  | 'PENDING_BLOCKCHAIN'
  | 'REGISTERED'
  | 'FAILED';

export type TransferStatus =
  | 'PENDING_BLOCKCHAIN'
  | 'AWAITING_RECEIPT'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';

export type VerificationResult =
  | 'AUTHENTIC'
  | 'NOT_FOUND'
  | 'NOT_REGISTERED'
  | 'HASH_MISMATCH'
  | 'BLOCKCHAIN_UNAVAILABLE';

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: ParticipantRole;
  requestedRole: ParticipantRole;
  accountStatus: AccountStatus;
  walletAddress?: string | null;
  rejectionReason?: string | null;
  onChainAuthorizeTxHash?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: ParticipantRole;
    requestedRole: ParticipantRole;
    accountStatus: AccountStatus;
    walletAddress?: string | null;
  };
}

export interface Product {
  _id: string;
  publicProductId: string;
  onChainProductId: string;
  metadata: {
    productName: string;
    manufacturer: string;
    batchNumber: string;
    manufacturingDate: string;
    productDescription: string;
  };
  metadataHash: string;
  manufacturerUserId: string;
  manufacturerWallet: string;
  currentOwnerUserId: string;
  currentOwnerWallet: string;
  pendingOwnerUserId?: string | null;
  pendingOwnerWallet?: string | null;
  registrationStatus: ProductRegistrationStatus;
  registrationTxHash?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Transfer {
  _id: string;
  productId: string;
  publicProductId: string;
  senderUserId: string;
  recipientUserId: string;
  senderWallet: string;
  recipientWallet: string;
  status: TransferStatus;
  initiationTxHash?: string | null;
  receiptTxHash?: string | null;
  createdAt?: string;
}

export interface ContractCallInfo {
  action: string;
  contractAddress: string;
  chainId: number;
  args: Record<string, string | number>;
  abiFragment?: string;
  note?: string;
}

export interface HistoryEvent {
  name: string;
  args: Record<string, string>;
  txHash: string;
  blockNumber: number;
}
