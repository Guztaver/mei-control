import {
  PixProvider,
  PixTransferRequest,
  PixTransferResponse,
  PixQrCodeRequest,
  PixQrCodeResponse,
  PixTransaction,
  PixBalance,
  PixWebhookEvent
} from './baseProvider';
import { CredentialStorage } from '@/services/secure/credentialStorage';
import { PixConfig } from '@/services/config/pixConfig';
import axios, { AxiosInstance } from 'axios';
import { createHmac } from 'crypto';

export class StarkBankProvider implements PixProvider {
  private client: AxiosInstance;
  private credentials: any;
  private initialized = false;

  constructor() {
    const config = PixConfig.getConfig();

    this.client = axios.create({
      baseURL: config.environment === 'production'
        ? 'https://api.starkbank.com'
        : 'https://api.api.starkbank.com',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'MEIControl/1.0.0',
      },
    });

    // Add request interceptor for authentication
    this.client.interceptors.request.use(
      (config) => {
        if (this.credentials) {
          config.headers['Authorization'] = this.generateAuthHeader();
          config.headers['Starkbank-Project'] = this.credentials.projectId;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('StarkBank API Error:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
        throw this.handleError(error);
      }
    );
  }

  async initialize(): Promise<void> {
    const config = PixConfig.getConfig();

    if (!config.credentials.starkbank) {
      throw new Error('StarkBank credentials not configured');
    }

    this.credentials = config.credentials.starkbank;
    this.initialized = true;

    // Validate credentials with a health check
    const isHealthy = await this.healthCheck();
    if (!isHealthy) {
      throw new Error('Failed to connect to StarkBank API');
    }

    console.log('StarkBank provider initialized successfully');
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/api/v2/pix/transfer', {
        params: { limit: 1 }
      });
      return response.status === 200;
    } catch (error) {
      console.error('StarkBank health check failed:', error);
      return false;
    }
  }

  async createTransfer(request: PixTransferRequest): Promise<PixTransferResponse> {
    this.ensureInitialized();

    try {
      const transferData = {
        amount: request.amount,
        taxId: request.recipientKey,
        name: request.recipientName,
        description: request.description || '',
        externalId: request.endToEndId || this.generateExternalId(),
        tags: ['meicontrol'],
      };

      const response = await this.client.post('/api/v2/pix/transfer', transferData);
      const starkTransfer = response.data.transfers[0];

      return this.mapStarkTransferToPixTransfer(starkTransfer);
    } catch (error) {
      console.error('Failed to create PIX transfer:', error);
      throw error;
    }
  }

  async getTransfer(id: string): Promise<PixTransferResponse | null> {
    this.ensureInitialized();

    try {
      const response = await this.client.get(`/api/v2/pix/transfer/${id}`);
      return this.mapStarkTransferToPixTransfer(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  async listTransfers(options?: {
    limit?: number;
    status?: string;
    after?: Date;
    before?: Date;
  }): Promise<PixTransaction[]> {
    this.ensureInitialized();

    try {
      const params: any = {
        limit: options?.limit || 100,
      };

      if (options?.status) {
        params.status = options.status;
      }

      if (options?.after) {
        params.after = options.after.toISOString().split('T')[0];
      }

      if (options?.before) {
        params.before = options.before.toISOString().split('T')[0];
      }

      const response = await this.client.get('/api/v2/pix/transfer', { params });

      return response.data.transfers.map((transfer: any) =>
        this.mapStarkTransferToPixTransaction(transfer)
      );
    } catch (error) {
      console.error('Failed to list PIX transfers:', error);
      throw error;
    }
  }

  async createQrCode(request: PixQrCodeRequest): Promise<PixQrCodeResponse> {
    this.ensureInitialized();

    try {
      const qrData = {
        amount: request.amount,
        name: request.recipientName,
        taxId: request.recipientKey,
        description: request.description || '',
        expiration: request.expiration || 86400, // 24 hours default
        single: request.singleUse !== false,
        tags: ['meicontrol'],
      };

      const response = await this.client.post('/api/v2/pix/reconciliation', qrData);
      const starkQrCode = response.data.reconciliations[0];

      return this.mapStarkQrCodeToPixQrCode(starkQrCode);
    } catch (error) {
      console.error('Failed to create PIX QR Code:', error);
      throw error;
    }
  }

  async getQrCode(id: string): Promise<PixQrCodeResponse | null> {
    this.ensureInitialized();

    try {
      const response = await this.client.get(`/api/v2/pix/reconciliation/${id}`);
      return this.mapStarkQrCodeToPixQrCode(response.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  async listQrCodes(options?: {
    limit?: number;
    status?: string;
  }): Promise<PixQrCodeResponse[]> {
    this.ensureInitialized();

    try {
      const params: any = {
        limit: options?.limit || 100,
      };

      if (options?.status) {
        params.status = options.status;
      }

      const response = await this.client.get('/api/v2/pix/reconciliation', { params });

      return response.data.reconciliations.map((qrCode: any) =>
        this.mapStarkQrCodeToPixQrCode(qrCode)
      );
    } catch (error) {
      console.error('Failed to list PIX QR Codes:', error);
      throw error;
    }
  }

  async getBalance(): Promise<PixBalance> {
    this.ensureInitialized();

    try {
      const response = await this.client.get('/api/v2/balance');
      const balance = response.data;

      return {
        available: balance.available,
        blocked: balance.blocked || 0,
        total: balance.total,
      };
    } catch (error) {
      console.error('Failed to get balance:', error);
      throw error;
    }
  }

  async processWebhook(event: PixWebhookEvent): Promise<PixTransaction | null> {
    this.ensureInitialized();

    try {
      // Based on event type, fetch the related transaction
      if (event.event === 'transfer') {
        return await this.getTransfer(event.data.id);
      } else if (event.event === 'deposit') {
        // Handle incoming deposits
        return this.mapStarkDepositToPixTransaction(event.data);
      }

      return null;
    } catch (error) {
      console.error('Failed to process webhook event:', error);
      return null;
    }
  }

  validateWebhookSignature(payload: string, signature: string): boolean {
    const webhookSecret = PixConfig.getWebhookSecret();

    if (!webhookSecret) {
      console.error('Webhook secret not configured');
      return false;
    }

    try {
      const expectedSignature = createHmac('sha256', webhookSecret)
        .update(payload)
        .digest('base64');

      return signature === expectedSignature;
    } catch (error) {
      console.error('Failed to validate webhook signature:', error);
      return false;
    }
  }

  async getLimits(): Promise<{
    daily: number;
    monthly: number;
    perTransaction: number;
  }> {
    const config = PixConfig.getConfig();
    return {
      daily: config.limits.dailyLimit,
      monthly: config.limits.monthlyLimit,
      perTransaction: config.limits.maxAmount,
    };
  }

  getProviderName(): string {
    return 'StarkBank';
  }

  // Private helper methods
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('StarkBank provider not initialized');
    }
  }

  private generateAuthHeader(): string {
    // StarkBank uses basic auth with empty username and private key as password
    const credentials = Buffer.from(`:${this.credentials.privateKey}`).toString('base64');
    return `Basic ${credentials}`;
  }

  private generateExternalId(): string {
    return `meicontrol_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private mapStarkTransferToPixTransfer(starkTransfer: any): PixTransferResponse {
    return {
      id: starkTransfer.id,
      endToEndId: starkTransfer.endToEndId,
      status: this.mapStarkStatus(starkTransfer.status),
      amount: starkTransfer.amount,
      recipientKey: starkTransfer.taxId,
      recipientName: starkTransfer.name,
      description: starkTransfer.description,
      createdAt: new Date(starkTransfer.created),
      confirmedAt: starkTransfer.confirmation ? new Date(starkTransfer.confirmation) : undefined,
      fee: starkTransfer.fee || 0,
    };
  }

  private mapStarkTransferToPixTransaction(starkTransfer: any): PixTransaction {
    return {
      id: starkTransfer.id,
      endToEndId: starkTransfer.endToEndId,
      amount: starkTransfer.amount,
      senderKey: undefined, // StarkBank doesn't provide sender key
      senderName: undefined,
      recipientKey: starkTransfer.taxId,
      recipientName: starkTransfer.name,
      description: starkTransfer.description,
      status: this.mapStarkStatus(starkTransfer.status),
      type: 'outgoing', // Transfers are always outgoing from our perspective
      createdAt: new Date(starkTransfer.created),
      confirmedAt: starkTransfer.confirmation ? new Date(starkTransfer.confirmation) : undefined,
      fee: starkTransfer.fee || 0,
    };
  }

  private mapStarkQrCodeToPixQrCode(starkQrCode: any): PixQrCodeResponse {
    return {
      id: starkQrCode.id,
      qrCode: starkQrCode.qrCode?.image || '',
      brCode: starkQrCode.qrCode?.brCode || '',
      status: this.mapStarkStatus(starkQrCode.status),
      amount: starkQrCode.amount,
      recipientName: starkQrCode.name,
      recipientKey: starkQrCode.taxId,
      description: starkQrCode.description,
      expiration: new Date(starkQrCode.expiration),
      singleUse: starkQrCode.single,
      createdAt: new Date(starkQrCode.created),
    };
  }

  private mapStarkDepositToPixTransaction(starkDeposit: any): PixTransaction {
    return {
      id: starkDeposit.id,
      endToEndId: starkDeposit.endToEndId,
      amount: starkDeposit.amount,
      senderKey: starkDeposit.senderTaxId,
      senderName: starkDeposit.senderName,
      recipientKey: starkDeposit.taxId,
      recipientName: starkDeposit.name,
      description: starkDeposit.description,
      status: this.mapStarkStatus(starkDeposit.status),
      type: 'incoming', // Deposits are incoming
      createdAt: new Date(starkDeposit.created),
      confirmedAt: starkDeposit.confirmation ? new Date(starkDeposit.confirmation) : undefined,
      fee: 0, // Deposits usually don't have fees
    };
  }

  private mapStarkStatus(starkStatus: string): PixTransferResponse['status'] {
    const statusMap: Record<string, PixTransferResponse['status']> = {
      'created': 'created',
      'registered': 'created',
      'confirmed': 'confirmed',
      'paid': 'paid',
      'failed': 'failed',
      'canceled': 'failed',
      'reversed': 'reversed',
    };

    return statusMap[starkStatus] || 'failed';
  }

  private handleError(error: any): Error {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      switch (status) {
        case 400:
          return new Error(`Invalid request: ${data.message || 'Bad request'}`);
        case 401:
          return new Error('Authentication failed: Invalid credentials');
        case 403:
          return new Error('Access forbidden: Insufficient permissions');
        case 404:
          return new Error('Resource not found');
        case 429:
          return new Error('Rate limit exceeded');
        case 500:
          return new Error('StarkBank server error');
        default:
          return new Error(`StarkBank API error: ${status} - ${data.message || 'Unknown error'}`);
      }
    } else if (error.request) {
      return new Error('Network error: Could not reach StarkBank API');
    } else {
      return new Error(`Request error: ${error.message}`);
    }
  }
}