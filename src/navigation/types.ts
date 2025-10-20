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
  Settings: undefined;
  Reports: undefined;
  Pix: undefined;
};

export type PixStackParamList = {
  Pix: undefined;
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
};