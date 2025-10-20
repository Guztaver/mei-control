export interface NFE {
  id: string;
  number: string;
  series: string;
  accessKey: string;
  status: 'draft' | 'pending' | 'authorized' | 'rejected' | 'cancelled';
  issueDate: string;
  authorizationDate?: string;
  cancellationDate?: string;
  totalValue: number;
  productsValue: number;
  taxesValue: number;
  discountValue: number;
  netValue: number;
  recipient: NFERecipient;
  sender: NFESender;
  products: NFEProduct[];
  taxes: NFETax[];
  payment: NFEPayment;
  qrCode?: string;
  xmlUrl?: string;
  pdfUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NFERecipient {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  document: string;
  documentType: 'cpf' | 'cnpj';
  address: NFEAddress;
  ie?: string; // Inscrição Estadual
}

export interface NFESender {
  id: string;
  name: string;
  tradeName: string;
  document: string;
  documentType: 'cnpj';
  address: NFEAddress;
  ie: string; // Inscrição Estadual
  cnae: string; // CNAE Code
  taxRegime: 'MEI' | 'Simples Nacional' | 'Lucro Presumido';
}

export interface NFEAddress {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface NFEProduct {
  id: string;
  code: string;
  description: string;
  ncm: string; // NCM Code
  cfop: string; // CFOP Code
  quantity: number;
  unit: string;
  unitValue: number;
  totalValue: number;
  taxRate: number;
  taxValue: number;
}

export interface NFETax {
  id: string;
  type: 'icms' | 'ipi' | 'pis' | 'cofins' | 'iss';
  name: string;
  rate: number;
  base: number;
  value: number;
}

export interface NFEPayment {
  id: string;
  method: 'money' | 'pix' | 'credit_card' | 'debit_card' | 'bank_transfer' | 'boleto';
  amount: number;
  installments?: number;
  cardBrand?: string;
  changeValue?: number;
}

export interface NFEConfig {
  id: string;
  senderId: string;
  certificatePath?: string;
  certificatePassword?: string;
  environment: 'production' | 'homologation';
  defaultSeries: string;
  nextNumber: number;
  autoAuthorize: boolean;
  emailNotifications: boolean;
  emailTemplate?: string;
}

export interface NFETemplate {
  id: string;
  name: string;
  description?: string;
  recipient?: NFERecipient;
  products: NFEProduct[];
  payment: NFEPayment;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NFEStats {
  totalIssued: number;
  totalValue: number;
  authorizedCount: number;
  rejectedCount: number;
  cancelledCount: number;
  monthlyStats: Array<{
    month: string;
    count: number;
    value: number;
  }>;
  topProducts: Array<{
    description: string;
    quantity: number;
    value: number;
  }>;
  averageTicket: number;
}

export interface NFEValidation {
  isValid: boolean;
  errors: Array<{
    field: string;
    message: string;
    code: string;
  }>;
  warnings: Array<{
    field: string;
    message: string;
    code: string;
  }>;
}