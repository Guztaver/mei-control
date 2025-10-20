export interface PixKey {
  id: string;
  type: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  value: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PixTransaction {
  id: string;
  amount: number;
  description?: string;
  pixKey: PixKey;
  recipientName: string;
  recipientBank: string;
  endToEndId: string;
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  createdAt: string;
  completedAt?: string;
  scheduledFor?: string;
  fee: number;
}

export interface PixQRCode {
  id: string;
  amount: number;
  description?: string;
  pixKey: PixKey;
  merchantName: string;
  merchantCity: string;
  txid: string;
  qrCodeData: string;
  qrCodeImage: string;
  expiresAt: string;
  isUsed: boolean;
  createdAt: string;
}

export interface PixLimit {
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsed: number;
  monthlyUsed: number;
  remainingDaily: number;
  remainingMonthly: number;
}

export interface PixSettings {
  isEnabled: boolean;
  defaultPixKey?: string;
  autoConfirmPayments: boolean;
  generateQrCodes: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  notificationEnabled: boolean;
}

export interface PixStats {
  totalReceived: number;
  totalSent: number;
  totalTransactions: number;
  averageTransaction: number;
  mostUsedKey: PixKey;
  transactionsByMonth: Array<{
    month: string;
    received: number;
    sent: number;
    count: number;
  }>;
}