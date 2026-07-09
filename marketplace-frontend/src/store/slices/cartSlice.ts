import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface CartItem {
  product: {
    _id: string;
    name: string;
    images: string[];
    pricing: {
      basePrice: number;
      discount: number;
      finalPrice: number;
    };
    inventory: {
      quantity: number;
    };
  };
  quantity: number;
  price: number;
  addedAt: string;
  seller: string;
}

interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  items: [],
  loading: false,
  error: null
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    cartStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    cartSuccess: (state, action: PayloadAction<CartItem[]>) => {
      state.loading = false;
      state.items = action.payload;
      state.error = null;
    },
    cartFail: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearCartLocal: (state) => {
      state.items = [];
      state.loading = false;
      state.error = null;
    }
  }
});

export const { cartStart, cartSuccess, cartFail, clearCartLocal } = cartSlice.actions;
export default cartSlice.reducer;
export type { CartItem, CartState };
export const selectCartTotal = (state: { cart: CartState }) => 
  state.cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

export const selectCartCount = (state: { cart: CartState }) => 
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
