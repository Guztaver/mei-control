import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { 
  NFE, 
  NFEConfig, 
  NFETemplate, 
  NFEStats, 
  NFEValidation,
  NFERecipient,
  NFEProduct,
  NFEPayment 
} from '@/types/nfe';

export const nfeApi = createApi({
  reducerPath: 'nfeApi',
  baseQuery: fakeBaseQuery(),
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
      queryFn: async ({ page = 1, limit = 20, status, startDate, endDate }) => {
        try {
          // Simulate API call with mock data
          const mockNFEs: NFE[] = [
            {
              id: '1',
              number: '000001',
              series: '1',
              accessKey: '43210412345678901234567890123456789012345678',
              status: 'authorized',
              issueDate: new Date().toISOString(),
              authorizationDate: new Date().toISOString(),
              totalValue: 150.00,
              productsValue: 127.12,
              taxesValue: 22.88,
              discountValue: 0.00,
              netValue: 150.00,
              recipient: {
                id: '1',
                name: 'Cliente Exemplo',
                email: 'cliente@example.com',
                phone: '(11) 99999-9999',
                document: '123.456.789-00',
                documentType: 'cpf',
                address: {
                  street: 'Rua Exemplo',
                  number: '123',
                  complement: 'Apto 45',
                  neighborhood: 'Centro',
                  city: 'São Paulo',
                  state: 'SP',
                  zipCode: '01234-567',
                  country: 'Brasil',
                },
              },
              sender: {
                id: '1',
                name: 'MEI Control Serviços',
                tradeName: 'MEI Control',
                document: '12.345.678/0001-90',
                address: {
                  street: 'Av. Principal',
                  number: '100',
                  neighborhood: 'Centro',
                  city: 'São Paulo',
                  state: 'SP',
                  zipCode: '01234-567',
                  country: 'Brasil',
                },
                ie: '123456789',
                cnae: '6201500',
                taxRegime: 'MEI',
              },
              products: [
                {
                  id: '1',
                  code: '001',
                  description: 'Serviço de Consultoria',
                  ncm: '00',
                  cfop: '5933',
                  quantity: 1,
                  unit: 'UN',
                  unitValue: 127.12,
                  totalValue: 127.12,
                  taxRate: 18,
                  taxValue: 22.88,
                },
              ],
              taxes: [
                {
                  id: '1',
                  type: 'pis',
                  name: 'PIS',
                  rate: 0.65,
                  base: 127.12,
                  value: 0.83,
                },
                {
                  id: '2',
                  type: 'cofins',
                  name: 'COFINS',
                  rate: 3,
                  base: 127.12,
                  value: 3.81,
                },
                {
                  id: '3',
                  type: 'iss',
                  name: 'ISS',
                  rate: 5,
                  base: 127.12,
                  value: 6.36,
                },
              ],
              payment: {
                id: '1',
                method: 'pix',
                amount: 150.00,
              },
              qrCode: 'mock_qr_code_data',
              xmlUrl: 'https://example.com/nfe/1.xml',
              pdfUrl: 'https://example.com/nfe/1.pdf',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ];
          return { data: mockNFEs };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['NFE'],
    }),

    getNFEById: builder.query<NFE, string>({
      queryFn: async (id) => {
        try {
          // Simulate API call
          const mockNFE: NFE = {
            id,
            number: '000001',
            series: '1',
            accessKey: '43210412345678901234567890123456789012345678',
            status: 'authorized',
            issueDate: new Date().toISOString(),
            authorizationDate: new Date().toISOString(),
            totalValue: 150.00,
            productsValue: 127.12,
            taxesValue: 22.88,
            discountValue: 0.00,
            netValue: 150.00,
            recipient: {
              id: '1',
              name: 'Cliente Exemplo',
              email: 'cliente@example.com',
              phone: '(11) 99999-9999',
              document: '123.456.789-00',
              documentType: 'cpf',
              address: {
                street: 'Rua Exemplo',
                number: '123',
                complement: 'Apto 45',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
            },
            sender: {
              id: '1',
              name: 'MEI Control Serviços',
              tradeName: 'MEI Control',
              document: '12.345.678/0001-90',
              address: {
                street: 'Av. Principal',
                number: '100',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
              ie: '123456789',
              cnae: '6201500',
              taxRegime: 'MEI',
            },
            products: [
              {
                id: '1',
                code: '001',
                description: 'Serviço de Consultoria',
                ncm: '00',
                cfop: '5933',
                quantity: 1,
                unit: 'UN',
                unitValue: 127.12,
                totalValue: 127.12,
                taxRate: 18,
                taxValue: 22.88,
              },
            ],
            taxes: [
              {
                id: '1',
                type: 'pis',
                name: 'PIS',
                rate: 0.65,
                base: 127.12,
                value: 0.83,
              },
              {
                id: '2',
                type: 'cofins',
                name: 'COFINS',
                rate: 3,
                base: 127.12,
                value: 3.81,
              },
              {
                id: '3',
                type: 'iss',
                name: 'ISS',
                rate: 5,
                base: 127.12,
                value: 6.36,
              },
            ],
            payment: {
              id: '1',
              method: 'pix',
              amount: 150.00,
            },
            qrCode: 'mock_qr_code_data',
            xmlUrl: 'https://example.com/nfe/1.xml',
            pdfUrl: 'https://example.com/nfe/1.pdf',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: mockNFE };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['NFE'],
    }),

    createNFE: builder.mutation<NFE, Omit<NFE, 'id' | 'accessKey' | 'status' | 'createdAt' | 'updatedAt'>>({
      queryFn: async (nfeData) => {
        try {
          const newNFE: NFE = {
            ...nfeData,
            id: Date.now().toString(),
            accessKey: `43210412345678901234567890123456789012345678`,
            status: 'draft',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: newNFE };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFE'],
    }),

    updateNFE: builder.mutation<NFE, { id: string; data: Partial<NFE> }>({
      queryFn: async ({ id, data }) => {
        try {
          const updatedNFE: NFE = {
            id,
            number: '000001',
            series: '1',
            accessKey: '43210412345678901234567890123456789012345678',
            status: 'draft',
            issueDate: new Date().toISOString(),
            totalValue: 150.00,
            productsValue: 127.12,
            taxesValue: 22.88,
            discountValue: 0.00,
            netValue: 150.00,
            recipient: {
              id: '1',
              name: 'Cliente Exemplo',
              email: 'cliente@example.com',
              phone: '(11) 99999-9999',
              document: '123.456.789-00',
              documentType: 'cpf',
              address: {
                street: 'Rua Exemplo',
                number: '123',
                complement: 'Apto 45',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
            },
            sender: {
              id: '1',
              name: 'MEI Control Serviços',
              tradeName: 'MEI Control',
              document: '12.345.678/0001-90',
              address: {
                street: 'Av. Principal',
                number: '100',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
              ie: '123456789',
              cnae: '6201500',
              taxRegime: 'MEI',
            },
            products: [],
            taxes: [],
            payment: {
              id: '1',
              method: 'pix',
              amount: 150.00,
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...data,
          };
          return { data: updatedNFE };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFE'],
    }),

    authorizeNFE: builder.mutation<NFE, string>({
      queryFn: async (id) => {
        try {
          // Simulate authorization process
          const authorizedNFE: NFE = {
            id,
            number: '000001',
            series: '1',
            accessKey: '43210412345678901234567890123456789012345678',
            status: 'authorized',
            issueDate: new Date().toISOString(),
            authorizationDate: new Date().toISOString(),
            totalValue: 150.00,
            productsValue: 127.12,
            taxesValue: 22.88,
            discountValue: 0.00,
            netValue: 150.00,
            recipient: {
              id: '1',
              name: 'Cliente Exemplo',
              email: 'cliente@example.com',
              phone: '(11) 99999-9999',
              document: '123.456.789-00',
              documentType: 'cpf',
              address: {
                street: 'Rua Exemplo',
                number: '123',
                complement: 'Apto 45',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
            },
            sender: {
              id: '1',
              name: 'MEI Control Serviços',
              tradeName: 'MEI Control',
              document: '12.345.678/0001-90',
              address: {
                street: 'Av. Principal',
                number: '100',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
              ie: '123456789',
              cnae: '6201500',
              taxRegime: 'MEI',
            },
            products: [
              {
                id: '1',
                code: '001',
                description: 'Serviço de Consultoria',
                ncm: '00',
                cfop: '5933',
                quantity: 1,
                unit: 'UN',
                unitValue: 127.12,
                totalValue: 127.12,
                taxRate: 18,
                taxValue: 22.88,
              },
            ],
            taxes: [
              {
                id: '1',
                type: 'pis',
                name: 'PIS',
                rate: 0.65,
                base: 127.12,
                value: 0.83,
              },
              {
                id: '2',
                type: 'cofins',
                name: 'COFINS',
                rate: 3,
                base: 127.12,
                value: 3.81,
              },
              {
                id: '3',
                type: 'iss',
                name: 'ISS',
                rate: 5,
                base: 127.12,
                value: 6.36,
              },
            ],
            payment: {
              id: '1',
              method: 'pix',
              amount: 150.00,
            },
            qrCode: 'mock_qr_code_data',
            xmlUrl: 'https://example.com/nfe/1.xml',
            pdfUrl: 'https://example.com/nfe/1.pdf',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: authorizedNFE };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFE'],
    }),

    cancelNFE: builder.mutation<NFE, { id: string; justification: string }>({
      queryFn: async ({ id, justification }) => {
        try {
          // Simulate cancellation process
          const cancelledNFE: NFE = {
            id,
            number: '000001',
            series: '1',
            accessKey: '43210412345678901234567890123456789012345678',
            status: 'cancelled',
            issueDate: new Date().toISOString(),
            authorizationDate: new Date().toISOString(),
            cancellationDate: new Date().toISOString(),
            totalValue: 150.00,
            productsValue: 127.12,
            taxesValue: 22.88,
            discountValue: 0.00,
            netValue: 150.00,
            recipient: {
              id: '1',
              name: 'Cliente Exemplo',
              email: 'cliente@example.com',
              phone: '(11) 99999-9999',
              document: '123.456.789-00',
              documentType: 'cpf',
              address: {
                street: 'Rua Exemplo',
                number: '123',
                complement: 'Apto 45',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
            },
            sender: {
              id: '1',
              name: 'MEI Control Serviços',
              tradeName: 'MEI Control',
              document: '12.345.678/0001-90',
              address: {
                street: 'Av. Principal',
                number: '100',
                neighborhood: 'Centro',
                city: 'São Paulo',
                state: 'SP',
                zipCode: '01234-567',
                country: 'Brasil',
              },
              ie: '123456789',
              cnae: '6201500',
              taxRegime: 'MEI',
            },
            products: [],
            taxes: [],
            payment: {
              id: '1',
              method: 'pix',
              amount: 150.00,
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: cancelledNFE };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFE'],
    }),

    // NF-e Templates
    getNFETemplates: builder.query<NFETemplate[], void>({
      queryFn: async () => {
        try {
          const mockTemplates: NFETemplate[] = [];
          return { data: mockTemplates };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['NFETemplate'],
    }),

    createNFETemplate: builder.mutation<NFETemplate, Omit<NFETemplate, 'id' | 'createdAt' | 'updatedAt'>>({
      queryFn: async (templateData) => {
        try {
          const newTemplate: NFETemplate = {
            ...templateData,
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          return { data: newTemplate };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFETemplate'],
    }),

    // NF-e Configuration
    getNFEConfig: builder.query<NFEConfig, void>({
      queryFn: async () => {
        try {
          const mockConfig: NFEConfig = {
            id: '1',
            senderId: '1',
            environment: 'homologation',
            defaultSeries: '1',
            nextNumber: 1,
            autoAuthorize: false,
            emailNotifications: true,
          };
          return { data: mockConfig };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      providesTags: ['NFEConfig'],
    }),

    updateNFEConfig: builder.mutation<NFEConfig, Partial<NFEConfig>>({
      queryFn: async (configData) => {
        try {
          const updatedConfig: NFEConfig = {
            id: '1',
            senderId: '1',
            environment: 'homologation',
            defaultSeries: '1',
            nextNumber: 1,
            autoAuthorize: false,
            emailNotifications: true,
            ...configData,
          };
          return { data: updatedConfig };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
      invalidatesTags: ['NFEConfig'],
    }),

    // NF-e Statistics
    getNFEStats: builder.query<NFEStats, { period?: 'month' | 'quarter' | 'year' }>({
      queryFn: async ({ period = 'month' }) => {
        try {
          const mockStats: NFEStats = {
            totalIssued: 25,
            totalValue: 15000.00,
            authorizedCount: 20,
            rejectedCount: 2,
            cancelledCount: 3,
            monthlyStats: [
              {
                month: '2024-01',
                count: 10,
                value: 6000.00,
              },
              {
                month: '2024-02',
                count: 15,
                value: 9000.00,
              },
            ],
            topProducts: [
              {
                description: 'Serviço de Consultoria',
                quantity: 15,
                value: 9000.00,
              },
            ],
            averageTicket: 600.00,
          };
          return { data: mockStats };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
    }),

    // NF-e Validation
    validateNFE: builder.mutation<NFEValidation, Partial<NFE>>({
      queryFn: async (nfeData) => {
        try {
          const mockValidation: NFEValidation = {
            isValid: true,
            errors: [],
            warnings: [],
          };
          return { data: mockValidation };
        } catch (error) {
          return { error: { status: 500, data: error } };
        }
      },
    }),
  }),
});

export const {
  useGetNFEsQuery,
  useGetNFEByIdQuery,
  useCreateNFEMutation,
  useUpdateNFEMutation,
  useAuthorizeNFEMutation,
  useCancelNFEMutation,
  useGetNFETemplatesQuery,
  useCreateNFETemplateMutation,
  useGetNFEConfigQuery,
  useUpdateNFEConfigMutation,
  useGetNFEStatsQuery,
  useValidateNFEMutation,
} = nfeApi;