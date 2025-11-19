import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

export interface TaxCalculation {
  id: string;
  userId: string;
  period: string; // YYYY-MM format
  totalRevenue: number;
  dasAmount: number;
  inssValue: number;
  issValue?: number;
  icmsValue?: number;
  status: 'pending' | 'paid' | 'overdue';
  dueDate: string;
  paymentDate?: string;
  barcode?: string;
  paymentLink?: string;
  businessType: 'COMERCIO' | 'INDUSTRIA' | 'SERVICOS' | 'COMERCIO_SERVICOS';
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaxCalculationData {
  period: string;
  totalRevenue: number;
  businessType: 'COMERCIO' | 'INDUSTRIA' | 'SERVICOS' | 'COMERCIO_SERVICOS';
  dasAmount: number;
  inssValue: number;
  issValue?: number;
  icmsValue?: number;
  dueDate: string;
}

export interface TaxPaymentData {
  calculationId: string;
  paymentMethod: 'boleto' | 'pix' | 'debit';
}

export const taxApi = createApi({
  reducerPath: 'taxApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['TaxCalculation'],
  endpoints: (builder) => ({
    // Tax calculations
    getTaxCalculations: builder.query<TaxCalculation[], { 
      year?: string; 
      status?: string; 
    }>({
      query: ({ year, status }) => ({
        url: 'tax/calculations',
        params: { year, status },
      }),
      providesTags: ['TaxCalculation'],
    }),

    getTaxCalculation: builder.query<TaxCalculation, string>({
      query: (id) => ({
        url: `tax/calculations/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'TaxCalculation', id }],
    }),

    createTaxCalculation: builder.mutation<TaxCalculation, CreateTaxCalculationData>({
      query: (data) => ({
        url: 'tax/calculations',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['TaxCalculation'],
    }),

    updateTaxCalculation: builder.mutation<TaxCalculation, { 
      id: string; 
      data: Partial<CreateTaxCalculationData> 
    }>({
      query: ({ id, data }) => ({
        url: `tax/calculations/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'TaxCalculation', id }],
    }),

    deleteTaxCalculation: builder.mutation<void, string>({
      query: (id) => ({
        url: `tax/calculations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['TaxCalculation'],
    }),

    // DAS Payment
    generateDasPayment: builder.mutation<{
      barcode: string;
      paymentLink: string;
      dueDate: string;
    }, string>({
      query: (calculationId) => ({
        url: `tax/calculations/${calculationId}/payment`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, calculationId) => [{ type: 'TaxCalculation', id: calculationId }],
    }),

    markAsPaid: builder.mutation<TaxCalculation, string>({
      query: (calculationId) => ({
        url: `tax/calculations/${calculationId}/paid`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, calculationId) => [{ type: 'TaxCalculation', id: calculationId }],
    }),

    // Tax Reports
    getTaxSummary: builder.query<{
      totalPaid: number;
      totalPending: number;
      totalOverdue: number;
      yearlyTotal: number;
      monthlyAverage: number;
    }, { year?: string }>({
      query: ({ year }) => ({
        url: 'tax/summary',
        params: { year },
      }),
      providesTags: ['TaxCalculation'],
    }),

    // Tax Documents
    getTaxDocuments: builder.query<Array<{
      id: string;
      name: string;
      type: 'das' | 'receipt' | 'declaration';
      url: string;
      createdAt: string;
    }>, { year?: string }>({
      query: ({ year }) => ({
        url: 'tax/documents',
        params: { year },
      }),
    }),
  }),
});

export const {
  useGetTaxCalculationsQuery,
  useGetTaxCalculationQuery,
  useCreateTaxCalculationMutation,
  useUpdateTaxCalculationMutation,
  useDeleteTaxCalculationMutation,
  useGenerateDasPaymentMutation,
  useMarkAsPaidMutation,
  useGetTaxSummaryQuery,
  useGetTaxDocumentsQuery,
} = taxApi;