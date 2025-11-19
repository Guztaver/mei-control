import { createApi } from '@reduxjs/toolkit/query/react';
import { RootState } from '../index';

// Fake base query that doesn't make HTTP requests
const fakeBaseQuery = () => {
  return async (args: any, api: any, extraOptions: any) => {
    // This base query will never be called since we use queryFn in all endpoints
    return { data: null };
  };
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery(),
  tagTypes: [
    'User',
    'Transaction',
    'Invoice',
    'TaxCalculation',
    'Insight',
    'PixKey',
    'PixTransaction',
    'PixQRCode',
    'PixSettings',
    'NFE',
    'NFEConfig',
    'NFETemplate',
    'Budget',
    'Category',
    'BankIntegration'
  ],
  endpoints: () => ({}),
});