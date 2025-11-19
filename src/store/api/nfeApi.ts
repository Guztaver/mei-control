import { apiSlice } from './apiSlice';
import {
  NFE,
  NFEConfig,
  NFETemplate,
  NFEStats,
  NFEValidation
} from '@/types/nfe';
import LocalDataService from '@/services/localDataService';

const localDataService = LocalDataService.getInstance();

export const nfeApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // NF-e Documents
    getNFEs: builder.query<NFE[], {
      page?: number;
      limit?: number;
      status?: string;
      startDate?: string;
      endDate?: string;
    }>({
      queryFn: async (params) => {
        try {
          // Mock pagination
          const nfes = await localDataService.getInvoices(); // Reusing invoices as NFEs
          return { data: nfes as any };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch NFEs' } } };
        }
      },
      providesTags: ['NFE'],
    }),

    getNFE: builder.query<NFE, string>({
      queryFn: async (id) => {
        try {
          const nfe = await localDataService.getNFE(id);
          if (!nfe) return { error: { status: 404, data: { message: 'NFE not found' } } };
          return { data: nfe as any };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch NFE' } } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    generateNFE: builder.mutation<NFE, string>({
      queryFn: async (id) => {
        try {
          const result = await localDataService.generateNFE(id);
          return { data: result.nfe };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to generate NFE' } } };
        }
      },
      invalidatesTags: (result, error, id) => [{ type: 'NFE', id }],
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
      invalidatesTags: (result, error, { id }) => [{ type: 'NFE', id }],
    }),

    getNFEStatus: builder.query<{ status: string; authorized?: boolean }, string>({
      queryFn: async (id) => {
        try {
          const result = await localDataService.getNFEStatus(id);
          return { data: result.nfeStatus };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to get NFE status' } } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    getNFEStats: builder.query<NFEStats, { period?: string }>({
      queryFn: async ({ period }) => {
        try {
          const stats = await localDataService.getNFEStats(period);
          return { data: stats };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch stats' } } };
        }
      },
      providesTags: ['NFE'],
    }),

    validateRecipient: builder.mutation<NFEValidation, { cnpj: string; name: string }>({
      queryFn: async (recipientData) => {
        try {
          const validation = await localDataService.validateRecipient(recipientData);
          return { data: validation };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Validation failed' } } };
        }
      },
    }),

    generatePDF: builder.mutation<{ pdfUrl: string }, string>({
      queryFn: async (id) => {
        try {
          const result = await localDataService.generatePDF(id);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to generate PDF' } } };
        }
      },
      invalidatesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    sendByEmail: builder.mutation<void, { id: string; recipientEmail: string }>({
      queryFn: async ({ id, recipientEmail }) => {
        try {
          await localDataService.sendByEmail(id, recipientEmail);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to send email' } } };
        }
      },
    }),

    getNFETemplates: builder.query<NFETemplate[], void>({
      queryFn: async () => {
        try {
          const templates = await localDataService.getNFETemplates();
          return { data: templates };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch templates' } } };
        }
      },
      providesTags: ['NFETemplate'],
    }),

    // NF-e Configuration
    getNFEConfig: builder.query<NFEConfig, void>({
      queryFn: async () => {
        try {
          const config = await localDataService.getNFEConfig();
          return { data: config };
        } catch (error) {
          return { error: { status: 500, data: { message: 'Failed to fetch config' } } };
        }
      },
      providesTags: ['NFEConfig'],
    }),

    updateNFEConfig: builder.mutation<NFEConfig, Partial<NFEConfig>>({
      queryFn: async (configData) => {
        try {
          const config = await localDataService.updateNFEConfig(configData);
          return { data: config };
        } catch (error) {
          return { error: { status: 400, data: { message: 'Failed to update config' } } };
        }
      },
      invalidatesTags: ['NFEConfig'],
    }),
  }),
});

// Export hooks
export const {
  useGetNFEsQuery,
  useGetNFEQuery,
  useGenerateNFEMutation,
  useCancelNFEMutation,
  useGetNFEStatusQuery,
  useGetNFEStatsQuery,
  useValidateRecipientMutation,
  useGeneratePDFMutation,
  useSendByEmailMutation,
  useGetNFETemplatesQuery,
  useGetNFEConfigQuery,
  useUpdateNFEConfigMutation,
} = nfeApi;