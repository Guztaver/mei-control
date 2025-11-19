import { apiSlice } from './apiSlice';
import LocalDataService from '@/services/localDataService';

const localDataService = LocalDataService.getInstance();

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

export const taxApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Tax calculations
    getTaxCalculations: builder.query<TaxCalculation[], {
      year?: string;
      status?: string;
    }>({
      queryFn: async () => {
        try {
          const calculations = await localDataService.getTaxCalculations();
          return { data: calculations as TaxCalculation[] };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch tax calculations' } } };
        }
      },
      providesTags: ['TaxCalculation'],
    }),

    getTaxCalculation: builder.query<TaxCalculation, string>({
      queryFn: async (id) => {
        try {
          // Mock get single
          const calculations = await localDataService.getTaxCalculations();
          const calculation = calculations.find(c => c.id === id);
          if (!calculation) return { error: { status: 404, data: { message: 'Calculation not found' } } };
          return { data: calculation as TaxCalculation };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch calculation' } } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'TaxCalculation', id }],
    }),

    createTaxCalculation: builder.mutation<TaxCalculation, CreateTaxCalculationData>({
      queryFn: async (data) => {
        try {
          const result = await localDataService.calculateTax(data.period);
          return { data: result.taxCalculation };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to create calculation' } } };
        }
      },
      invalidatesTags: ['TaxCalculation'],
    }),

    updateTaxCalculation: builder.mutation<TaxCalculation, {
      id: string;
      data: Partial<CreateTaxCalculationData>
    }>({
      queryFn: async ({ id, data }) => {
        // Mock update
        return { data: {} as TaxCalculation };
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'TaxCalculation', id }],
    }),

    deleteTaxCalculation: builder.mutation<void, string>({
      queryFn: async (id) => {
        // Mock delete
        return { data: undefined };
      },
      invalidatesTags: ['TaxCalculation'],
    }),

    // DAS Payment
    generateDasPayment: builder.mutation<{
      barcode: string;
      paymentLink: string;
      dueDate: string;
    }, string>({
      queryFn: async (calculationId) => {
        return {
          data: {
            barcode: '1234567890',
            paymentLink: 'https://example.com/pay',
            dueDate: new Date().toISOString(),
          }
        };
      },
      invalidatesTags: (result, error, calculationId) => [{ type: 'TaxCalculation', id: calculationId }],
    }),

    markAsPaid: builder.mutation<TaxCalculation, string>({
      queryFn: async (calculationId) => {
        // Mock mark as paid
        return { data: {} as TaxCalculation };
      },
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
      queryFn: async () => {
        return {
          data: {
            totalPaid: 1000,
            totalPending: 200,
            totalOverdue: 0,
            yearlyTotal: 1200,
            monthlyAverage: 100,
          }
        };
      },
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
      queryFn: async () => {
        return {
          data: []
        };
      },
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