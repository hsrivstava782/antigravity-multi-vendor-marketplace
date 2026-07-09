import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UserProfile {
  id: string;
  email: string;
  userType: 'buyer' | 'seller' | 'admin';
  firstName: string;
  lastName: string;
  phone?: string;
  profileImage?: string;
  sellerProfile?: {
    shopName: string;
    shopDescription: string;
    shopImage: string;
    category: string;
    verificationStatus: 'pending' | 'verified' | 'rejected';
    bankAccount: string;
    panNumber: string;
    gstNumber: string;
    rating: number;
    totalSales: number;
    reviewCount: number;
    totalRevenue: number;
    rejectionReason?: string;
  };
}

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  token: localStorage.getItem('token'),
  user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null,
  isAuthenticated: !!localStorage.getItem('token'),
  loading: false,
  error: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    authSuccess: (state, action: PayloadAction<{ token: string; user: UserProfile }>) => {
      state.loading = false;
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.error = null;
      localStorage.setItem('token', action.payload.token);
      localStorage.setItem('user', JSON.stringify(action.payload.user));
    },
    authFail: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateProfileSuccess: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
      localStorage.setItem('user', JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
});

export const { authStart, authSuccess, authFail, updateProfileSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
export type { UserProfile, AuthState };
