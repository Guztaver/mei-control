import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { PixKey, PixTransaction, PixQRCode, PixSettings } from '@/types/pix';

interface PixState {
  keys: PixKey[];
  transactions: PixTransaction[];
  qrcodes: PixQRCode[];
  settings: PixSettings;
  selectedKey: PixKey | null;
  isSendingPix: boolean;
  isGeneratingQR: boolean;
  lastTransaction: PixTransaction | null;
  error: string | null;
}

const initialState: PixState = {
  keys: [],
  transactions: [],
  qrcodes: [],
  settings: {
    id: '',
    userId: '',
    isEnabled: false,
    autoConfirmPayments: false,
    generateQrCodes: false,
    dailyLimit: 5000.00,
    monthlyLimit: 50000.00,
    notificationEnabled: true,
    createdAt: '',
    updatedAt: '',
  },
  selectedKey: null,
  isSendingPix: false,
  isGeneratingQR: false,
  lastTransaction: null,
  error: null,
};

const pixSlice = createSlice({
  name: 'pix',
  initialState,
  reducers: {
    setPixKeys: (state, action: PayloadAction<PixKey[]>) => {
      state.keys = action.payload;
      // Set default key as selected if none selected
      if (!state.selectedKey && state.keys.length > 0) {
        state.selectedKey = state.keys.find(key => key.isDefault) || state.keys[0];
      }
    },
    addPixKey: (state, action: PayloadAction<PixKey>) => {
      state.keys.push(action.payload);
    },
    removePixKey: (state, action: PayloadAction<string>) => {
      state.keys = state.keys.filter(key => key.id !== action.payload);
      if (state.selectedKey?.id === action.payload) {
        state.selectedKey = state.keys.length > 0 ? state.keys[0] : null;
      }
    },
    setSelectedKey: (state, action: PayloadAction<PixKey | null>) => {
      state.selectedKey = action.payload;
    },
    setPixTransactions: (state, action: PayloadAction<PixTransaction[]>) => {
      state.transactions = action.payload;
    },
    addPixTransaction: (state, action: PayloadAction<PixTransaction>) => {
      state.transactions.unshift(action.payload);
      state.lastTransaction = action.payload;
    },
    updateTransactionStatus: (state, action: PayloadAction<{ id: string; status: PixTransaction['status'] }>) => {
      const transaction = state.transactions.find(t => t.id === action.payload.id);
      if (transaction) {
        transaction.status = action.payload.status;
        if (action.payload.status === 'completed') {
          transaction.completedAt = new Date().toISOString();
        }
      }
    },
    setPixQRCodes: (state, action: PayloadAction<PixQRCode[]>) => {
      state.qrcodes = action.payload;
    },
    addPixQRCode: (state, action: PayloadAction<PixQRCode>) => {
      state.qrcodes.unshift(action.payload);
    },
    updateQRCodeStatus: (state, action: PayloadAction<{ id: string; isUsed: boolean }>) => {
      const qrcode = state.qrcodes.find(qr => qr.id === action.payload.id);
      if (qrcode) {
        qrcode.isUsed = action.payload.isUsed;
      }
    },
    setPixSettings: (state, action: PayloadAction<PixSettings>) => {
      state.settings = action.payload;
    },
    updatePixSettings: (state, action: PayloadAction<Partial<PixSettings>>) => {
      state.settings = { ...state.settings, ...action.payload };
    },
    setSendingPix: (state, action: PayloadAction<boolean>) => {
      state.isSendingPix = action.payload;
    },
    setGeneratingQR: (state, action: PayloadAction<boolean>) => {
      state.isGeneratingQR = action.payload;
    },
    setPixError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearPixError: (state) => {
      state.error = null;
    },
    resetPixState: () => initialState,
  },
});

export const {
  setPixKeys,
  addPixKey,
  removePixKey,
  setSelectedKey,
  setPixTransactions,
  addPixTransaction,
  updateTransactionStatus,
  setPixQRCodes,
  addPixQRCode,
  updateQRCodeStatus,
  setPixSettings,
  updatePixSettings,
  setSendingPix,
  setGeneratingQR,
  setPixError,
  clearPixError,
  resetPixState,
} = pixSlice.actions;

export default pixSlice.reducer;