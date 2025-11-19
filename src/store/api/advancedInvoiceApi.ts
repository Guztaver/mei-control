import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import LocalDataService from '@/services/localDataService';

export interface RecurringInvoiceTemplate {
  id: string;
  name: string;
  description: string;
  customerId: string;
  items: InvoiceItem[];
  paymentTerms: {
    dueDays: number;
    lateFee: number;
    discountDays?: number;
    discountPercent?: number;
  };
  frequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';
  customFrequencyDays?: number;
  nextDueDate: string;
  isActive: boolean;
  autoGenerate: boolean;
  sendEmail: boolean;
  sendWhatsApp: boolean;
  emailRecipients: string[];
  whatsappRecipients: string[];
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  code?: string;
  category?: string;
  taxes?: {
    icms: number;
    iss: number;
    pis: number;
    cofins: number;
  };
}

export interface AdvancedInvoice {
  id: string;
  number: string;
  series: string;
  status: 'draft' | 'pending' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  type: 'product' | 'service' | 'mixed';
  customerId: string;
  customer: {
    name: string;
    email?: string;
    phone?: string;
    document?: string;
    address?: {
      street: string;
      number: string;
      complement?: string;
      neighborhood: string;
      city: string;
      state: string;
      zipCode: string;
    };
  };
  items: InvoiceItem[];
  totals: {
    subtotal: number;
    discounts: number;
    taxes: {
      icms: number;
      iss: number;
      pis: number;
      cofins: number;
      total: number;
    };
    total: number;
  };
  payment: {
    method: 'cash' | 'bank_transfer' | 'pix' | 'credit_card' | 'boleto';
    condition: 'cash' | 'installment';
    installments?: number;
    dueDate: string;
    paidDate?: string;
  };
  nfe?: {
    number: string;
    key: string;
    url: string;
    status: 'pending' | 'approved' | 'rejected' | 'cancelled';
    issuedAt?: string;
    authorizedAt?: string;
    cancellationReason?: string;
  };
  delivery: {
    method: 'email' | 'whatsapp' | 'print' | 'api';
    status: 'pending' | 'sent' | 'delivered' | 'failed';
    sentAt?: string;
    deliveredAt?: string;
    failureReason?: string;
    attempts: number;
  };
  metadata: {
    templateId?: string;
    isRecurring: boolean;
    parentInvoiceId?: string;
    notes?: string;
    attachments: string[];
    tags: string[];
  };
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
  paidAt?: string;
}

export interface InvoiceAnalytics {
  period: string;
  totalInvoices: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  averageAmount: number;
  paymentMethods: Array<{
    method: string;
    count: number;
    amount: number;
    percentage: number;
  }>;
  customerBreakdown: Array<{
    customerId: string;
    customerName: string;
    invoiceCount: number;
    totalAmount: number;
    percentage: number;
  }>;
  trends: {
    monthlyGrowth: number;
    yearlyGrowth: number;
    averagePaymentTime: number;
    latePaymentRate: number;
  };
}

export interface EmailDelivery {
  id: string;
  invoiceId: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  template: string;
  variables: Record<string, string>;
  status: 'pending' | 'sent' | 'delivered' | 'bounced' | 'failed';
  sentAt?: string;
  deliveredAt?: string;
  bounceReason?: string;
  openCount: number;
  clickCount: number;
  createdAt: string;
}

export interface WhatsAppDelivery {
  id: string;
  invoiceId: string;
  to: string[];
  message: string;
  template: string;
  variables: Record<string, string>;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  failureReason?: string;
  createdAt: string;
}

export type InvoiceDelivery = EmailDelivery | WhatsAppDelivery;

export const advancedInvoiceApi = createApi({
  reducerPath: 'advancedInvoiceApi',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Invoice', 'Template', 'Analytics', 'Delivery'],
  endpoints: (builder) => ({
    // Recurring Invoice Templates
    getRecurringTemplates: builder.query<RecurringInvoiceTemplate[], {
      isActive?: boolean;
      frequency?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getRecurringTemplates(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Template'],
    }),

    getRecurringTemplate: builder.query<RecurringInvoiceTemplate, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getRecurringTemplate(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Template', id }],
    }),

    createRecurringTemplate: builder.mutation<RecurringInvoiceTemplate, Partial<RecurringInvoiceTemplate>>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createRecurringTemplate(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Template'],
    }),

    updateRecurringTemplate: builder.mutation<RecurringInvoiceTemplate, { id: string; data: Partial<RecurringInvoiceTemplate> }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateRecurringTemplate(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Template', id }],
    }),

    deleteRecurringTemplate: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteRecurringTemplate(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Template'],
    }),

    // Advanced Invoices
    getAdvancedInvoices: builder.query<AdvancedInvoice[], {
      status?: string;
      startDate?: string;
      endDate?: string;
      customerId?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getAdvancedInvoices(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Invoice'],
    }),

    getAdvancedInvoice: builder.query<AdvancedInvoice, string>({
      queryFn: async (id) => {
        try {
          const data = await LocalDataService.getInstance().getAdvancedInvoice(id);
          return { data: data! };
        } catch (error) {
          return { error: { status: 404, statusText: 'Not Found', data: error } };
        }
      },
      providesTags: (result, error, id) => [{ type: 'Invoice', id }],
    }),

    createAdvancedInvoice: builder.mutation<AdvancedInvoice, Partial<AdvancedInvoice>>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createAdvancedInvoice(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Invoice', 'Analytics'],
    }),

    updateAdvancedInvoice: builder.mutation<AdvancedInvoice, { id: string; data: Partial<AdvancedInvoice> }>({
      queryFn: async ({ id, data }) => {
        try {
          const result = await LocalDataService.getInstance().updateAdvancedInvoice(id, data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { id }) => [{ type: 'Invoice', id }, 'Analytics'],
    }),

    deleteAdvancedInvoice: builder.mutation<void, string>({
      queryFn: async (id) => {
        try {
          await LocalDataService.getInstance().deleteAdvancedInvoice(id);
          return { data: undefined };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Invoice', 'Analytics'],
    }),

    // NF-e Integration
    generateNFE: builder.mutation<AdvancedInvoice, string>({
      queryFn: async (invoiceId) => {
        try {
          const data = await LocalDataService.getInstance().generateNFE(invoiceId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, id) => [{ type: 'Invoice', id }],
    }),

    cancelNFE: builder.mutation<AdvancedInvoice, { invoiceId: string; reason: string }>({
      queryFn: async ({ invoiceId, reason }) => {
        try {
          const data = await LocalDataService.getInstance().cancelNFE(invoiceId, reason);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: (result, error, { invoiceId }) => [{ type: 'Invoice', id: invoiceId }],
    }),

    consultNFE: builder.query<{ status: string; protocol?: string; message?: string }, string>({
      queryFn: async (invoiceId) => {
        try {
          const data = await LocalDataService.getInstance().consultNFE(invoiceId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    // Delivery
    sendInvoiceEmail: builder.mutation<InvoiceDelivery, {
      invoiceId: string;
      recipients: string[];
      subject?: string;
      message?: string;
      attachPDF?: boolean;
      attachXML?: boolean;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().sendInvoiceEmail(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Delivery'],
    }),

    getEmailDeliveries: builder.query<InvoiceDelivery[], string>({
      queryFn: async (invoiceId) => {
        try {
          const data = await LocalDataService.getInstance().getEmailDeliveries(invoiceId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Delivery'],
    }),

    sendInvoiceWhatsApp: builder.mutation<InvoiceDelivery, {
      invoiceId: string;
      phone: string;
      message?: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().sendInvoiceWhatsApp(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Delivery'],
    }),

    getWhatsAppDeliveries: builder.query<InvoiceDelivery[], string>({
      queryFn: async (invoiceId) => {
        try {
          const data = await LocalDataService.getInstance().getWhatsAppDeliveries(invoiceId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Delivery'],
    }),

    // Analytics & Reports
    getInvoiceAnalytics: builder.query<InvoiceAnalytics, {
      startDate: string;
      endDate: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().getInvoiceAnalytics(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Analytics'],
    }),

    getCustomerInvoiceHistory: builder.query<AdvancedInvoice[], string>({
      queryFn: async (customerId) => {
        try {
          const data = await LocalDataService.getInstance().getCustomerInvoiceHistory(customerId);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Invoice'],
    }),

    // Batch Operations
    batchGenerateInvoices: builder.mutation<{ success: string[]; failed: string[] }, string[]>({
      queryFn: async (invoiceIds) => {
        try {
          const data = await LocalDataService.getInstance().batchGenerateInvoices(invoiceIds);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    batchSendInvoices: builder.mutation<{ success: string[]; failed: string[] }, {
      invoiceIds: string[];
      channel: 'email' | 'whatsapp';
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().batchSendInvoices(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Delivery'],
    }),

    batchCancelNFEs: builder.mutation<{ success: string[]; failed: string[] }, {
      invoiceIds: string[];
      reason: string;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().batchCancelNFEs(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      invalidatesTags: ['Invoice'],
    }),

    // Search
    searchInvoices: builder.query<AdvancedInvoice[], {
      query: string;
      filters?: any;
    }>({
      queryFn: async (params) => {
        try {
          const data = await LocalDataService.getInstance().searchInvoices(params);
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
      providesTags: ['Invoice'],
    }),

    // Templates
    getInvoiceTemplates: builder.query<any[], void>({
      queryFn: async () => {
        try {
          const data = await LocalDataService.getInstance().getInvoiceTemplates();
          return { data };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),

    createInvoiceTemplate: builder.mutation<any, any>({
      queryFn: async (data) => {
        try {
          const result = await LocalDataService.getInstance().createInvoiceTemplate(data);
          return { data: result };
        } catch (error) {
          return { error: { status: 500, statusText: 'Internal Server Error', data: error } };
        }
      },
    }),
  }),
});

export const {
  useGetRecurringTemplatesQuery,
  useGetRecurringTemplateQuery,
  useCreateRecurringTemplateMutation,
  useUpdateRecurringTemplateMutation,
  useDeleteRecurringTemplateMutation,
  useGetAdvancedInvoicesQuery,
  useGetAdvancedInvoiceQuery,
  useCreateAdvancedInvoiceMutation,
  useUpdateAdvancedInvoiceMutation,
  useDeleteAdvancedInvoiceMutation,
  useGenerateNFEMutation,
  useCancelNFEMutation,
  useConsultNFEQuery,
  useSendInvoiceEmailMutation,
  useGetEmailDeliveriesQuery,
  useSendInvoiceWhatsAppMutation,
  useGetWhatsAppDeliveriesQuery,
  useGetInvoiceAnalyticsQuery,
  useGetCustomerInvoiceHistoryQuery,
  useBatchGenerateInvoicesMutation,
  useBatchSendInvoicesMutation,
  useBatchCancelNFEsMutation,
  useSearchInvoicesQuery,
  useGetInvoiceTemplatesQuery,
  useCreateInvoiceTemplateMutation,
} = advancedInvoiceApi;