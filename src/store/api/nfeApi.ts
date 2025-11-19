import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { 
  NFE, 
  NFEConfig, 
  NFETemplate, 
  NFEStats, 
  NFEValidation
} from '@/types/nfe';

export const nfeApi = createApi({
  reducerPath: 'nfeApi',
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
  tagTypes: ['NFE', 'NFEConfig', 'NFETemplate'],
  endpoints: (builder) => ({
    // NF-e Documents
    getNFEs: builder.query<NFE[], { 
      page?: number; 
      limit?: number; 
      status?: string; 
      startDate?: string; 
      endDate?: string;
    }>({
      query: ({ page = 1, limit = 20, status, startDate, endDate }) => ({
        url: '/',
        params: { page, limit, status, startDate, endDate },
      }),
      providesTags: ['NFE'],
    }),

    getNFE: builder.query<NFE, string>({
      query: (id) => `/${id}`,
      providesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    generateNFE: builder.mutation<NFE, string>({
      query: (id) => ({
        url: `/${id}/generate-nfe`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    cancelNFE: builder.mutation<void, { id: string; justification: string }>({
      query: ({ id, justification }) => ({
        url: `/${id}/cancel-nfe`,
        method: 'POST',
        body: { justification },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'NFE', id }],
    }),

    getNFEStatus: builder.query<{ status: string; authorized?: boolean }, string>({
      query: (id) => `/${id}/nfe-status`,
      providesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    getNFEStats: builder.query<NFEStats, { period?: string }>({
      query: ({ period }) => ({
        url: '/nfe-stats',
        params: { period },
      }),
      providesTags: ['NFE'],
    }),

    validateRecipient: builder.mutation<NFEValidation, { cnpj: string; name: string }>({
      query: (recipientData) => ({
        url: '/validate-recipient',
        method: 'POST',
        body: recipientData,
      }),
    }),

    generatePDF: builder.mutation<{ pdfUrl: string }, string>({
      query: (id) => ({
        url: `/${id}/generate-pdf`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'NFE', id }],
    }),

    sendByEmail: builder.mutation<void, { id: string; recipientEmail: string }>({
      query: ({ id, recipientEmail }) => ({
        url: `/${id}/send-email`,
        method: 'POST',
        body: { recipientEmail },
      }),
    }),

    getNFETemplates: builder.query<NFETemplate[], void>({
      query: () => '/nfe-templates',
      providesTags: ['NFETemplate'],
    }),

    // NF-e Configuration
    getNFEConfig: builder.query<NFEConfig, void>({
      query: () => '/nfe-config',
      providesTags: ['NFEConfig'],
    }),

    updateNFEConfig: builder.mutation<NFEConfig, Partial<NFEConfig>>({
      query: (configData) => ({
        url: '/nfe-config',
        method: 'PUT',
        body: configData,
      }),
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