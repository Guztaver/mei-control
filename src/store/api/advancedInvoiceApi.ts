import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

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
      query: ({ isActive, frequency }) => ({
        url: 'invoices/templates/recurring',
        params: { isActive, frequency },
      }),
      providesTags: ['Template'],
    }),

    getRecurringTemplate: builder.query<RecurringInvoiceTemplate, string>({
      query: (id) => ({
        url: `invoices/templates/recurring/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'Template', id }],
    }),

    createRecurringTemplate: builder.mutation<RecurringInvoiceTemplate, {
      name: string;
      description: string;
      customerId: string;
      items: InvoiceItem[];
      paymentTerms: any;
      frequency: string;
      customFrequencyDays?: number;
      nextDueDate: string;
      autoGenerate: boolean;
      sendEmail: boolean;
      sendWhatsApp: boolean;
      emailRecipients: string[];
      whatsappRecipients: string[];
    }>({
      query: (data) => ({
        url: 'invoices/templates/recurring',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Template'],
    }),

    updateRecurringTemplate: builder.mutation<RecurringInvoiceTemplate, {
      id: string;
      data: Partial<RecurringInvoiceTemplate>;
    }>({
      query: ({ id, data }) => ({
        url: `invoices/templates/recurring/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Template', id }],
    }),

    deleteRecurringTemplate: builder.mutation<void, string>({
      query: (id) => ({
        url: `invoices/templates/recurring/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Template'],
    }),

    // Advanced Invoice Management
    getAdvancedInvoices: builder.query<AdvancedInvoice[], {
      status?: string;
      customerId?: string;
      startDate?: string;
      endDate?: string;
      type?: string;
      isRecurring?: boolean;
      page?: number;
      limit?: number;
    }>({
      query: ({ status, customerId, startDate, endDate, type, isRecurring, page, limit }) => ({
        url: 'invoices/advanced',
        params: { status, customerId, startDate, endDate, type, isRecurring, page, limit },
      }),
      providesTags: ['Invoice'],
    }),

    getAdvancedInvoice: builder.query<AdvancedInvoice, string>({
      query: (id) => ({
        url: `invoices/advanced/${id}`,
      }),
      providesTags: (result, error, id) => [{ type: 'Invoice', id }],
    }),

    createAdvancedInvoice: builder.mutation<AdvancedInvoice, {
      customerId: string;
      items: InvoiceItem[];
      payment: any;
      delivery?: any;
      metadata?: any;
    }>({
      query: (data) => ({
        url: 'invoices/advanced',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Invoice'],
    }),

    updateAdvancedInvoice: builder.mutation<AdvancedInvoice, {
      id: string;
      data: Partial<AdvancedInvoice>;
    }>({
      query: ({ id, data }) => ({
        url: `invoices/advanced/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Invoice', id }],
    }),

    deleteAdvancedInvoice: builder.mutation<void, string>({
      query: (id) => ({
        url: `invoices/advanced/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Invoice'],
    }),

    // Automatic NFE Generation
    generateNFE: builder.mutation<AdvancedInvoice, {
      invoiceId: string;
      issueImmediately?: boolean;
      testMode?: boolean;
    }>({
      query: ({ invoiceId, issueImmediately, testMode }) => ({
        url: `invoices/${invoiceId}/nfe/generate`,
        method: 'POST',
        body: { issueImmediately, testMode },
      }),
      invalidatesTags: ['Invoice'],
    }),

    cancelNFE: builder.mutation<AdvancedInvoice, {
      invoiceId: string;
      reason: string;
      justificativa?: string;
    }>({
      query: ({ invoiceId, reason, justificativa }) => ({
        url: `invoices/${invoiceId}/nfe/cancel`,
        method: 'POST',
        body: { reason, justificativa },
      }),
      invalidatesTags: ['Invoice'],
    }),

    consultNFE: builder.query<{
      status: string;
      key: string;
      url?: string;
      issuedAt?: string;
      authorizedAt?: string;
      events: Array<{
        date: string;
        description: string;
        status: string;
      }>;
    }, string>({
      query: (invoiceId) => ({
        url: `invoices/${invoiceId}/nfe/consult`,
      }),
      providesTags: ['Invoice'],
    }),

    // Email Delivery
    sendInvoiceEmail: builder.mutation<EmailDelivery, {
      invoiceId: string;
      to: string[];
      cc?: string[];
      bcc?: string[];
      template?: string;
      variables?: Record<string, string>;
      attachments?: string[];
    }>({
      query: (data) => ({
        url: 'invoices/delivery/email',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Delivery', 'Invoice'],
    }),

    getEmailDeliveries: builder.query<EmailDelivery[], {
      invoiceId?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
    }>({
      query: ({ invoiceId, status, startDate, endDate }) => ({
        url: 'invoices/delivery/email',
        params: { invoiceId, status, startDate, endDate },
      }),
      providesTags: ['Delivery'],
    }),

    // WhatsApp Delivery
    sendInvoiceWhatsApp: builder.mutation<WhatsAppDelivery, {
      invoiceId: string;
      to: string[];
      template?: string;
      variables?: Record<string, string>;
      includePDF?: boolean;
    }>({
      query: (data) => ({
        url: 'invoices/delivery/whatsapp',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Delivery', 'Invoice'],
    }),

    getWhatsAppDeliveries: builder.query<WhatsAppDelivery[], {
      invoiceId?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
    }>({
      query: ({ invoiceId, status, startDate, endDate }) => ({
        url: 'invoices/delivery/whatsapp',
        params: { invoiceId, status, startDate, endDate },
      }),
      providesTags: ['Delivery'],
    }),

    // Invoice Analytics
    getInvoiceAnalytics: builder.query<InvoiceAnalytics, {
      startDate: string;
      endDate: string;
      groupBy?: 'month' | 'quarter' | 'year';
      customerId?: string;
    }>({
      query: ({ startDate, endDate, groupBy, customerId }) => ({
        url: 'invoices/analytics',
        params: { startDate, endDate, groupBy, customerId },
      }),
      providesTags: ['Analytics'],
    }),

    getCustomerInvoiceHistory: builder.query<{
      customerId: string;
      invoices: AdvancedInvoice[];
      summary: {
        totalInvoices: number;
        totalAmount: number;
        paidAmount: number;
        pendingAmount: number;
        averagePaymentTime: number;
        latePaymentRate: number;
      };
    }, {
      customerId: string;
      startDate?: string;
      endDate?: string;
      limit?: number;
    }>({
      query: ({ customerId, startDate, endDate, limit }) => ({
        url: `invoices/customers/${customerId}/history`,
        params: { startDate, endDate, limit },
      }),
      providesTags: ['Invoice'],
    }),

    // Batch Operations
    batchGenerateInvoices: builder.mutation<{
      generated: number;
      failed: number;
      errors: string[];
    }, {
      templateIds: string[];
      dateRange?: { startDate: string; endDate: string };
    }>({
      query: ({ templateIds, dateRange }) => ({
        url: 'invoices/batch/generate',
        method: 'POST',
        body: { templateIds, dateRange },
      }),
      invalidatesTags: ['Invoice'],
    }),

    batchSendInvoices: builder.mutation<{
      sent: number;
      failed: number;
      errors: string[];
    }, {
      invoiceIds: string[];
      method: 'email' | 'whatsapp' | 'both';
    }>({
      query: ({ invoiceIds, method }) => ({
        url: 'invoices/batch/send',
        method: 'POST',
        body: { invoiceIds, method },
      }),
      invalidatesTags: ['Delivery'],
    }),

    batchCancelNFEs: builder.mutation<{
      cancelled: number;
      failed: number;
      errors: string[];
    }, {
      invoiceIds: string[];
      reason: string;
    }>({
      query: ({ invoiceIds, reason }) => ({
        url: 'invoices/batch/cancel-nfe',
        method: 'POST',
        body: { invoiceIds, reason },
      }),
      invalidatesTags: ['Invoice'],
    }),

    // Advanced Search and Filtering
    searchInvoices: builder.query<{
      invoices: AdvancedInvoice[];
      total: number;
      page: number;
      totalPages: number;
    }, {
      query: string;
      filters?: {
        status?: string[];
        customerId?: string[];
        dateRange?: { startDate: string; endDate: string };
        amountRange?: { min: number; max: number };
        tags?: string[];
      };
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      page?: number;
      limit?: number;
    }>({
      query: ({ query, filters, sortBy, sortOrder, page, limit }) => ({
        url: 'invoices/search',
        method: 'POST',
        body: { query, filters, sortBy, sortOrder, page, limit },
      }),
      providesTags: ['Invoice'],
    }),

    // Invoice Templates
    getInvoiceTemplates: builder.query<Array<{
      id: string;
      name: string;
      description: string;
      type: 'service' | 'product' | 'mixed';
      items: InvoiceItem[];
      isDefault: boolean;
      usageCount: number;
    }>, {
      type?: string;
    }>({
      query: ({ type }) => ({
        url: 'invoices/templates',
        params: { type },
      }),
      providesTags: ['Template'],
    }),

    createInvoiceTemplate: builder.mutation<any, {
      name: string;
      description: string;
      type: string;
      items: InvoiceItem[];
    }>({
      query: (data) => ({
        url: 'invoices/templates',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Template'],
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