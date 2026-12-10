import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';


interface WalletState {
  installed: boolean;
  connectedAddress: string | null;
  chainId: number | null;
  linking: boolean;
  txPending: boolean;
  lastTxHash: string | null;
  error: string | null;
}

const initialState: WalletState = {
  installed: typeof window !== 'undefined' && Boolean(window.ethereum),
  connectedAddress: null,
  chainId: null,
  linking: false,
  txPending: false,
  lastTxHash: null,
  error: null,
};

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    setInstalled(state, action: PayloadAction<boolean>) {
      state.installed = action.payload;
    },
    setWallet(
      state,
      action: PayloadAction<{
        address?: string | null;
        chainId?: number | null;
      }>,
    ) {
      // Partial updates so accountsChanged / chainChanged do not wipe the other field.
      if ('address' in action.payload) {
        state.connectedAddress = action.payload.address ?? null;
      }
      if ('chainId' in action.payload) {
        state.chainId = action.payload.chainId ?? null;
      }
      state.error = null;
    },
    setLinking(state, action: PayloadAction<boolean>) {
      state.linking = action.payload;
    },
    setTxPending(state, action: PayloadAction<boolean>) {
      state.txPending = action.payload;
    },
    setLastTxHash(state, action: PayloadAction<string | null>) {
      state.lastTxHash = action.payload;
    },
    setWalletError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    resetWallet(state) {
      state.connectedAddress = null;
      state.chainId = null;
      state.linking = false;
      state.txPending = false;
      state.lastTxHash = null;
      state.error = null;
    },
  },
});

export const {
  setInstalled,
  setWallet,
  setLinking,
  setTxPending,
  setLastTxHash,
  setWalletError,
  resetWallet,
} = walletSlice.actions;
export default walletSlice.reducer;
