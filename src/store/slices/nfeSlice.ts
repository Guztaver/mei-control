import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { NFE, NFEConfig, NFETemplate } from '@/types/nfe';

interface NFEState {
  nfes: NFE[];
  templates: NFETemplate[];
  config: NFEConfig | null;
  selectedNFE: NFE | null;
  isLoading: boolean;
  isAuthorizing: boolean;
  isCancelling: boolean;
  error: string | null;
  validationErrors: Array<{
    field: string;
    message: string;
    code: string;
  }>;
}

const initialState: NFEState = {
  nfes: [],
  templates: [],
  config: null,
  selectedNFE: null,
  isLoading: false,
  isAuthorizing: false,
  isCancelling: false,
  error: null,
  validationErrors: [],
};

const nfeSlice = createSlice({
  name: 'nfe',
  initialState,
  reducers: {
    setNFEs: (state, action: PayloadAction<NFE[]>) => {
      state.nfes = action.payload;
    },
    addNFE: (state, action: PayloadAction<NFE>) => {
      state.nfes.unshift(action.payload);
    },
    updateNFE: (state, action: PayloadAction<NFE>) => {
      const index = state.nfes.findIndex(nfe => nfe.id === action.payload.id);
      if (index !== -1) {
        state.nfes[index] = action.payload;
      }
    },
    removeNFE: (state, action: PayloadAction<string>) => {
      state.nfes = state.nfes.filter(nfe => nfe.id !== action.payload);
    },
    setSelectedNFE: (state, action: PayloadAction<NFE | null>) => {
      state.selectedNFE = action.payload;
    },
    setNFEStatus: (state, action: PayloadAction<{ id: string; status: NFE['status'] }>) => {
      const nfe = state.nfes.find(n => n.id === action.payload.id);
      if (nfe) {
        nfe.status = action.payload.status;
        if (action.payload.status === 'authorized') {
          nfe.authorizationDate = new Date().toISOString();
        } else if (action.payload.status === 'cancelled') {
          nfe.cancellationDate = new Date().toISOString();
        }
      }
    },
    setTemplates: (state, action: PayloadAction<NFETemplate[]>) => {
      state.templates = action.payload;
    },
    addTemplate: (state, action: PayloadAction<NFETemplate>) => {
      state.templates.push(action.payload);
    },
    updateTemplate: (state, action: PayloadAction<NFETemplate>) => {
      const index = state.templates.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.templates[index] = action.payload;
      }
    },
    removeTemplate: (state, action: PayloadAction<string>) => {
      state.templates = state.templates.filter(t => t.id !== action.payload);
    },
    setConfig: (state, action: PayloadAction<NFEConfig>) => {
      state.config = action.payload;
    },
    updateConfig: (state, action: PayloadAction<Partial<NFEConfig>>) => {
      if (state.config) {
        state.config = { ...state.config, ...action.payload };
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setAuthorizing: (state, action: PayloadAction<boolean>) => {
      state.isAuthorizing = action.payload;
    },
    setCancelling: (state, action: PayloadAction<boolean>) => {
      state.isCancelling = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setValidationErrors: (state, action: PayloadAction<NFEState['validationErrors']>) => {
      state.validationErrors = action.payload;
    },
    clearValidationErrors: (state) => {
      state.validationErrors = [];
    },
    resetNFEState: () => initialState,
  },
});

export const {
  setNFEs,
  addNFE,
  updateNFE,
  removeNFE,
  setSelectedNFE,
  setNFEStatus,
  setTemplates,
  addTemplate,
  updateTemplate,
  removeTemplate,
  setConfig,
  updateConfig,
  setLoading,
  setAuthorizing,
  setCancelling,
  setError,
  clearError,
  setValidationErrors,
  clearValidationErrors,
  resetNFEState,
} = nfeSlice.actions;

export default nfeSlice.reducer;