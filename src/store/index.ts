import { configureStore } from '@reduxjs/toolkit';
import { authSliceReducer } from './slices/authSlice';
import { transactionSliceReducer } from './slices/transactionSlice';
import { invoiceSliceReducer } from './slices/invoiceSlice';
import { insightsSliceReducer } from './slices/insightsSlice';
import preferencesSliceReducer from './slices/preferencesSlice';
import pixSliceReducer from './slices/pixSlice';
import nfeSliceReducer from './slices/nfeSlice';
import budgetSliceReducer from './slices/budgetSlice';
import { apiSlice } from './api/apiSlice';
import { preferencesApi } from './api/preferencesApi';
import { pixApi } from './api/pixApi';
import { nfeApi } from './api/nfeApi';
import { budgetApi } from './api/budgetApi';
import { taxApi } from './api/taxApi';
import { categorizationApi } from './api/categorizationApi';
import { offlineApi } from './api/offlineApi';
import { aiAnalyticsApi } from './api/aiAnalyticsApi';
import { advancedInvoiceApi } from './api/advancedInvoiceApi';
import { bankIntegrationApi } from './api/bankIntegrationApi';

export const store = configureStore({
  reducer: {
    auth: authSliceReducer,
    transactions: transactionSliceReducer,
    invoices: invoiceSliceReducer,
    insights: insightsSliceReducer,
    preferences: preferencesSliceReducer,
    pix: pixSliceReducer,
    nfe: nfeSliceReducer,
    budget: budgetSliceReducer,
    api: apiSlice.reducer,
    [preferencesApi.reducerPath]: preferencesApi.reducer,
    [pixApi.reducerPath]: pixApi.reducer,
    [nfeApi.reducerPath]: nfeApi.reducer,
    [budgetApi.reducerPath]: budgetApi.reducer,
    [taxApi.reducerPath]: taxApi.reducer,
    [categorizationApi.reducerPath]: categorizationApi.reducer,
    [offlineApi.reducerPath]: offlineApi.reducer,
    [aiAnalyticsApi.reducerPath]: aiAnalyticsApi.reducer,
    [advancedInvoiceApi.reducerPath]: advancedInvoiceApi.reducer,
    [bankIntegrationApi.reducerPath]: bankIntegrationApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }).concat(apiSlice.middleware, preferencesApi.middleware, pixApi.middleware, nfeApi.middleware, budgetApi.middleware, taxApi.middleware, categorizationApi.middleware, offlineApi.middleware, aiAnalyticsApi.middleware, advancedInvoiceApi.middleware, bankIntegrationApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;