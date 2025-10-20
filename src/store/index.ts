import { configureStore } from '@reduxjs/toolkit';
import { authSliceReducer } from './slices/authSlice';
import { transactionSliceReducer } from './slices/transactionSlice';
import { invoiceSliceReducer } from './slices/invoiceSlice';
import { insightsSliceReducer } from './slices/insightsSlice';
import preferencesSliceReducer from './slices/preferencesSlice';
import pixSliceReducer from './slices/pixSlice';
import nfeSliceReducer from './slices/nfeSlice';
import { apiSlice } from './api/apiSlice';
import { preferencesApi } from './api/preferencesApi';
import { pixApi } from './api/pixApi';
import { nfeApi } from './api/nfeApi';

export const store = configureStore({
  reducer: {
    auth: authSliceReducer,
    transactions: transactionSliceReducer,
    invoices: invoiceSliceReducer,
    insights: insightsSliceReducer,
    preferences: preferencesSliceReducer,
    pix: pixSliceReducer,
    nfe: nfeSliceReducer,
    api: apiSlice.reducer,
    [preferencesApi.reducerPath]: preferencesApi.reducer,
    [pixApi.reducerPath]: pixApi.reducer,
    [nfeApi.reducerPath]: nfeApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }).concat(apiSlice.middleware, preferencesApi.middleware, pixApi.middleware, nfeApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;