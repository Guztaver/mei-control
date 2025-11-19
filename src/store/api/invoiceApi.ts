import { apiSlice } from './apiSlice';
import { Invoice } from '@/types/invoice';
import LocalDataService from '@/services/localDataService';

const localDataService = LocalDataService.getInstance();

export const invoiceApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Invoice CRUD operations
    getInvoices: builder.query<Invoice[], {
      page?: number;
      limit?: number;
      status?: string;
      startDate?: string;
      endDate?: string;
    }>({
      queryFn: async (params) => {
        try {
          // Mock pagination by returning all or slicing if needed
          const invoices = await localDataService.getInvoices();
          return { data: invoices };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch invoices' } } };
        }
      },
      providesTags: ['Invoice'],
    }),

    getInvoiceById: builder.query<Invoice, string>({
      queryFn: async (id) => {
        try {
          const invoice = await localDataService.getInvoice(id);
          if (!invoice) return { error: { status: 404, data: { message: 'Invoice not found' } } };
          return { data: invoice };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch invoice' } } };
        }
      },
      providesTags: ['Invoice'],
    }),

    createInvoice: builder.mutation<Invoice, Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>>({
      queryFn: async (invoiceData) => {
        try {
          const invoice = await localDataService.createInvoice(invoiceData);
          return { data: invoice };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to create invoice' } } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    updateInvoice: builder.mutation<Invoice, { id: string; data: Partial<Invoice> }>({
      queryFn: async ({ id, data }) => {
        try {
          const invoice = await localDataService.updateInvoice(id, data);
          return { data: invoice };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to update invoice' } } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    deleteInvoice: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await localDataService.deleteInvoice(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to delete invoice' } } };
        }
      },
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
      queryFn: async ({ id }) => {
        try {
          const result = await localDataService.generateNFE(id);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to generate NFE' } } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    cancelNFE: builder.mutation<void, { id: string; justification: string }>({
      queryFn: async ({ id, justification }) => {
        try {
          await localDataService.cancelNFE(id, justification);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to cancel NFE' } } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    getNFEStatus: builder.query<{
      invoice: Invoice;
      nfeStatus: {
        status: string;
        authorized?: boolean;
      };
    }, string>({
      queryFn: async (id) => {
        try {
          const result = await localDataService.getNFEStatus(id);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to get NFE status' } } };
        }
      },
      providesTags: ['Invoice'],
    }),

    // Tax calculations
    getTaxCalculations: builder.query<any[], void>({
      queryFn: async () => {
        try {
          const result = await localDataService.getTaxCalculations();
          return { data: result };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to get tax calculations' } } };
        }
      },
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
      queryFn: async ({ period }) => {
        try {
          const result = await localDataService.calculateTax(period);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to calculate tax' } } };
        }
      },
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