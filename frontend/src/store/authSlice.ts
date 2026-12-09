import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../api/endpoints';
import { apiErrorMessage, setStoredToken, getStoredToken } from '../api/client';
import type { AccountStatus, ParticipantRole, User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  status: 'idle' | 'loading' | 'authenticated' | 'anonymous';
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: getStoredToken(),
  status: getStoredToken() ? 'loading' : 'anonymous',
  error: null,
};

export const bootstrapAuth = createAsyncThunk('auth/bootstrap', async () => {
  if (!getStoredToken()) return null;
  return authApi.me();
});

export const login = createAsyncThunk(
  'auth/login',
  async (body: { email: string; password: string }, { rejectWithValue }) => {
    try {
      return await authApi.login(body);
    } catch (err) {
      return rejectWithValue(apiErrorMessage(err));
    }
  },
);

export const register = createAsyncThunk(
  'auth/register',
  async (
    body: {
      name: string;
      email: string;
      password: string;
      requestedRole: ParticipantRole;
    },
    { rejectWithValue },
  ) => {
    try {
      return await authApi.register(body);
    } catch (err) {
      return rejectWithValue(apiErrorMessage(err));
    }
  },
);

export const refreshMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    return await authApi.me();
  } catch (err) {
    return rejectWithValue(apiErrorMessage(err));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.status = 'anonymous';
      state.error = null;
      setStoredToken(null);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        if (!action.payload) {
          state.status = 'anonymous';
          state.user = null;
          return;
        }
        state.user = normalizeUser(action.payload);
        state.status = 'authenticated';
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.status = 'anonymous';
        setStoredToken(null);
      })
      .addCase(login.pending, (state) => {
        state.error = null;
        state.status = 'loading';
      })
      .addCase(login.fulfilled, (state, action) => {
        setStoredToken(action.payload.accessToken);
        state.token = action.payload.accessToken;
        state.user = fromAuthUser(action.payload.user);
        state.status = 'authenticated';
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'anonymous';
        state.error = String(action.payload || 'Login failed');
      })
      .addCase(register.fulfilled, (state, action) => {
        setStoredToken(action.payload.accessToken);
        state.token = action.payload.accessToken;
        state.user = fromAuthUser(action.payload.user);
        state.status = 'authenticated';
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'anonymous';
        state.error = String(action.payload || 'Registration failed');
      })
      .addCase(refreshMe.fulfilled, (state, action) => {
        state.user = normalizeUser(action.payload);
      });
  },
});

function fromAuthUser(u: AuthResponseUser): User {
  return {
    id: u.id,
    _id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    requestedRole: u.requestedRole,
    accountStatus: u.accountStatus as AccountStatus,
    walletAddress: u.walletAddress,
  };
}

interface AuthResponseUser {
  id: string;
  name: string;
  email: string;
  role: ParticipantRole;
  requestedRole: ParticipantRole;
  accountStatus: string;
  walletAddress?: string | null;
}

function normalizeUser(u: User): User {
  return {
    ...u,
    id: u.id || u._id,
    _id: u._id || u.id,
  };
}

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
