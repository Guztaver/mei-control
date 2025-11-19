export interface PixTransferRequest {
  amount: number;
  recipientKey: string;
  recipientName: string;
  description?: string;
  endToEndId?: string;
}

export interface PixTransferResponse {
  id: string;
  endToEndId: string;
  status: 'created' | 'confirmed' | 'paid' | 'failed' | 'reversed';
  amount: number;
  recipientKey: string;
  recipientName: string;
  description?: string;
  createdAt: Date;
  confirmedAt?: Date;
  fee: number;
}

export interface PixQrCodeRequest {
  amount: number;
  recipientName: string;
  recipientKey: string;
  description?: string;
  expiration?: number; // seconds
  singleUse?: boolean;
}

export interface PixQrCodeResponse {
  id: string;
  qrCode: string;
  brCode: string;
  status: 'active' | 'paid' | 'expired';
  amount: number;
  recipientName: string;
  recipientKey: string;
  description?: string;
  expiration: Date;
  singleUse: boolean;
  createdAt: Date;
}

export interface PixTransaction {
  id: string;
  endToEndId?: string;
  amount: number;
  senderKey?: string;
  senderName?: string;
  recipientKey: string;
  recipientName: string;
  description?: string;
  status: 'created' | 'confirmed' | 'paid' | 'failed' | 'reversed';
  type: 'incoming' | 'outgoing';
  createdAt: Date;
  confirmedAt?: Date;
  fee: number;
}

export interface PixBalance {
  available: number;
  blocked: number;
  total: number;
}

export interface PixWebhookEvent {
  id: string;
  event: 'transfer' | 'deposit' | 'refund' | 'qr_code' | 'invoice';
  type: 'created' | 'confirmed' | 'paid' | 'failed' | 'reversed' | 'expired';
  data: any;
  timestamp: Date;
  signature: string;
}

export interface PixProvider {
  /**
   * Initialize the provider with credentials
   */
  initialize(): Promise<void>;

  /**
   * Check if provider is properly configured and connected
   */
  healthCheck(): Promise<boolean>;

  /**
   * Create a PIX transfer (send money)
   */
  createTransfer(request: PixTransferRequest): Promise<PixTransferResponse>;

  /**
   * Get transfer details by ID
   */
  getTransfer(id: string): Promise<PixTransferResponse | null>;

  /**
   * List transfers with optional filters
   */
  listTransfers(options?: {
    limit?: number;
    status?: string;
    after?: Date;
    before?: Date;
  }): Promise<PixTransaction[]>;

  /**
   * Create a PIX QR Code for receiving money
   */
  createQrCode(request: PixQrCodeRequest): Promise<PixQrCodeResponse>;

  /**
   * Get QR Code details by ID
   */
  getQrCode(id: string): Promise<PixQrCodeResponse | null>;

  /**
   * List QR Codes
   */
  listQrCodes(options?: {
    limit?: number;
    status?: string;
  }): Promise<PixQrCodeResponse[]>;

  /**
   * Get account balance
   */
  getBalance(): Promise<PixBalance>;

  /**
   * Process webhook events
   */
  processWebhook(event: PixWebhookEvent): Promise<PixTransaction | null>;

  /**
   * Validate webhook signature
   */
  validateWebhookSignature(payload: string, signature: string): boolean;

  /**
   * Get transaction limits
   */
  getLimits(): Promise<{
    daily: number;
    monthly: number;
    perTransaction: number;
  }>;

  /**
   * Get provider name
   */
  getProviderName(): string;
}