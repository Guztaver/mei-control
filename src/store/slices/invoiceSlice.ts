import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Invoice, TaxCalculation } from '@/types/invoice';

interface InvoiceState {
  invoices: Invoice[];
  taxCalculations: TaxCalculation[];
  isLoading: boolean;
  error: string | null;
  filters: {
    status?: Invoice['status'];
    dateRange?: {
      start: string;
      end: string;
    };
  };
}

const initialState: InvoiceState = {
  invoices: [],
  taxCalculations: [],
  isLoading: false,
  error: null,
  filters: {},
};

const invoiceSlice = createSlice({
  name: 'invoices',
  initialState,
  reducers: {
    setInvoices: (state, action: PayloadAction<Invoice[]>) => {
      state.invoices = action.payload;
    },
    addInvoice: (state, action: PayloadAction<Invoice>) => {
      state.invoices.unshift(action.payload);
    },
    updateInvoice: (state, action: PayloadAction<Invoice>) => {
      const index = state.invoices.findIndex(i => i.id === action.payload.id);
      if (index !== -1) {
        state.invoices[index] = action.payload;
      }
    },
    deleteInvoice: (state, action: PayloadAction<string>) => {
      state.invoices = state.invoices.filter(i => i.id !== action.payload);
    },
    setTaxCalculations: (state, action: PayloadAction<TaxCalculation[]>) => {
      state.taxCalculations = action.payload;
    },
    addTaxCalculation: (state, action: PayloadAction<TaxCalculation>) => {
      state.taxCalculations.unshift(action.payload);
    },
    updateTaxCalculation: (state, action: PayloadAction<TaxCalculation>) => {
      const index = state.taxCalculations.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.taxCalculations[index] = action.payload;
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setFilters: (state, action: PayloadAction<Partial<InvoiceState['filters']>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {};
    },
  },
});

export const {
  setInvoices,
  addInvoice,
  updateInvoice,
  deleteInvoice,
  setTaxCalculations,
  addTaxCalculation,
  updateTaxCalculation,
  setLoading,
  setError,
  setFilters,
  clearFilters,
} = invoiceSlice.actions;

export const invoiceSliceReducer = invoiceSlice.reducer;