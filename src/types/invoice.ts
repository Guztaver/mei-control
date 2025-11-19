export interface Invoice {
  id: string;
  userId: string;
  number: string;
  amount: number;
  status: 'pending' | 'paid' | 'cancelled' | 'overdue';
  issueDate: string;
  dueDate?: string;
  clientName?: string;
  clientCnpj?: string;
  description?: string;
  xmlUrl?: string;
  createdAt: string;
}

export interface InvoiceFormData {
  number: string;
  amount: string;
  clientName: string;
  clientCnpj: string;
  description: string;
  issueDate: string;
  dueDate: string;
}

export interface TaxCalculation {
  id: string;
  userId: string;
  period: string; // 'YYYY-MM'
  dasAmount: number;
  status: 'pending' | 'paid' | 'overdue';
  dueDate: string;
  paymentDate?: string;
  barcode?: string;
  createdAt: string;
}