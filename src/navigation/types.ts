export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Onboarding: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Invoices: undefined;
  Insights: undefined;
  AI: undefined;
  Profile: undefined;
  Reports: undefined;
  Pix: undefined;
};

export type PixStackParamList = {
  PixHome: undefined;
  SendPix: undefined;
  GenerateQR: undefined;
  PixKeys: undefined;
  PixHistory: undefined;
};

export type TransactionStackParamList = {
  TransactionList: undefined;
  AddTransaction: { type?: 'income' | 'expense' };
  TransactionDetail: { transactionId: string };
};

export type InvoiceStackParamList = {
  InvoiceList: undefined;
  AddInvoice: undefined;
  InvoiceDetail: { invoiceId: string };
  TaxCalculator: undefined;
  NFETemplates: undefined;
};

export type AIStackParamList = {
  AIAnalytics: undefined;
};

export type BankStackParamList = {
  BankIntegration: undefined;
};