import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { Invoice } from '@/types/invoice';

export const invoiceApi = createApi({
  reducerPath: 'invoiceApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/invoices',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as any).auth.token;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Invoice'],
  endpoints: (builder) => ({
    // Invoice CRUD operations
    getInvoices: builder.query<Invoice[], { 
      page?: number; 
      limit?: number; 
      status?: string; 
      startDate?: string; 
      endDate?: string;
    }>({
      query: ({ page = 1, limit = 20, status, startDate, endDate }) => ({
        url: '',
        params: { page, limit, status, startDate, endDate },
      }),
      providesTags: ['Invoice'],
    }),

    getInvoiceById: builder.query<Invoice, string>({
      query: (id) => `/${id}`,
      providesTags: ['Invoice'],
    }),

    createInvoice: builder.mutation<Invoice, Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>>({
      query: (invoiceData) => ({
        url: '',
        method: 'POST',
        body: invoiceData,
      }),
      invalidatesTags: ['Invoice'],
    }),

    updateInvoice: builder.mutation<Invoice, { id: string; data: Partial<Invoice> }>({
      query: ({ id, data }) => ({
        url: `/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Invoice'],
    }),

    deleteInvoice: builder.mutation<void, string>({
      query: (id) => ({
        url: `/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Invoice'],
    }),

    // NF-e specific operations
    generateNFE: builder.mutation<{
      invoice: Invoice;
      nfe: {
        number: string;
        verificationCode: string;
        xmlUrl: string;
        pdfUrl: string;
      };
    }, { 
      id: string;
      clientName: string;
      clientCnpj: string;
      description?: string;
    }>({
      query: ({ id, ...nfeData }) => ({
        url: `/${id}/generate-nfe`,
        method: 'POST',
        body: nfeData,
      }),
      invalidatesTags: ['Invoice'],
    }),

    cancelNFE: builder.mutation<void, { id: string; justification: string }>({
      query: ({ id, justification }) => ({
        url: `/${id}/cancel-nfe`,
        method: 'POST',
        body: { justification },
      }),
      invalidatesTags: ['Invoice'],
    }),

    getNFEStatus: builder.query<{
      invoice: Invoice;
      nfeStatus: {
        status: string;
        authorized?: boolean;
      };
    }, string>({
      query: (id) => `/${id}/nfe-status`,
      providesTags: ['Invoice'],
    }),

    // Tax calculations
    getTaxCalculations: builder.query<any[], void>({
      query: () => '/tax/calculations',
      providesTags: ['Invoice'],
    }),

    calculateTax: builder.mutation<{
      taxCalculation: any;
      totalRevenue: number;
      effectiveRate: number;
      commerceRate: number;
      industryRate: number;
      servicesRate: number;
    }, { period: string }>({
      query: ({ period }) => ({
        url: '/tax/calculate',
        method: 'POST',
        body: { period },
      }),
      invalidatesTags: ['Invoice'],
    }),
  }),
});

export const {
  useGetInvoicesQuery,
  useGetInvoiceByIdQuery,
  useCreateInvoiceMutation,
  useUpdateInvoiceMutation,
  useDeleteInvoiceMutation,
  useGenerateNFEMutation,
  useCancelNFEMutation,
  useGetNFEStatusQuery,
  useGetTaxCalculationsQuery,
  useCalculateTaxMutation,
} = invoiceApi;