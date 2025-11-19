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
import { randomBytes } from 'crypto';

export class MockPixProvider implements PixProvider {
  private initialized = false;
  private transfers: Map<string, PixTransferResponse> = new Map();
  private qrCodes: Map<string, PixQrCodeResponse> = new Map();
  private transactions: PixTransaction[] = [];
  private currentBalance: PixBalance = {
    available: 10000.00,
    blocked: 0,
    total: 10000.00,
  };

  async initialize(): Promise<void> {
    console.log('Mock PIX provider initialized');
    this.initialized = true;

    // Add some sample data for testing
    await this.addSampleData();
  }

  async healthCheck(): Promise<boolean> {
    return this.initialized;
  }

  async createTransfer(request: PixTransferRequest): Promise<PixTransferResponse> {
    this.ensureInitialized();

    // Simulate processing time
    await this.delay(1000);

    const transfer: PixTransferResponse = {
      id: this.generateId(),
      endToEndId: this.generateEndToEndId(),
      status: 'created',
      amount: request.amount,
      recipientKey: request.recipientKey,
      recipientName: request.recipientName,
      description: request.description,
      createdAt: new Date(),
      fee: this.calculateFee(request.amount),
    };

    this.transfers.set(transfer.id, transfer);

    // Simulate async confirmation after 2 seconds
    setTimeout(() => {
      transfer.status = 'confirmed';
      transfer.confirmedAt = new Date();
      this.updateBalance(request.amount, 'outgoing');

      // Add to transaction history
      this.transactions.push({
        id: transfer.id,
        endToEndId: transfer.endToEndId,
        amount: transfer.amount,
        recipientKey: transfer.recipientKey,
        recipientName: transfer.recipientName,
        description: transfer.description,
        status: transfer.status,
        type: 'outgoing',
        createdAt: transfer.createdAt,
        confirmedAt: transfer.confirmedAt,
        fee: transfer.fee,
      });
    }, 2000);

    return transfer;
  }

  async getTransfer(id: string): Promise<PixTransferResponse | null> {
    this.ensureInitialized();
    return this.transfers.get(id) || null;
  }

  async listTransfers(options?: {
    limit?: number;
    status?: string;
    after?: Date;
    before?: Date;
  }): Promise<PixTransaction[]> {
    this.ensureInitialized();

    let filtered = [...this.transactions];

    if (options?.status) {
      filtered = filtered.filter(t => t.status === options.status);
    }

    if (options?.after) {
      filtered = filtered.filter(t => t.createdAt >= options.after!);
    }

    if (options?.before) {
      filtered = filtered.filter(t => t.createdAt <= options.before!);
    }

    return filtered
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, options?.limit || 100);
  }

  async createQrCode(request: PixQrCodeRequest): Promise<PixQrCodeResponse> {
    this.ensureInitialized();

    await this.delay(500);

    const expiration = new Date();
    expiration.setSeconds(expiration.getSeconds() + (request.expiration || 86400));

    const qrCode: PixQrCodeResponse = {
      id: this.generateId(),
      qrCode: this.generateMockQrCodeImage(),
      brCode: this.generateMockBrCode(request),
      status: 'active',
      amount: request.amount,
      recipientName: request.recipientName,
      recipientKey: request.recipientKey,
      description: request.description,
      expiration,
      singleUse: request.singleUse !== false,
      createdAt: new Date(),
    };

    this.qrCodes.set(qrCode.id, qrCode);

    // Simulate QR Code payment after 30 seconds for testing
    if (Math.random() > 0.7) { // 30% chance of immediate payment for testing
      setTimeout(() => {
        qrCode.status = 'paid';
        this.updateBalance(request.amount, 'incoming');

        // Add incoming transaction
        this.transactions.push({
          id: this.generateId(),
          endToEndId: this.generateEndToEndId(),
          amount: request.amount,
          senderKey: '12345678901', // Mock sender
          senderName: 'Cliente Teste',
          recipientKey: request.recipientKey,
          recipientName: request.recipientName,
          description: request.description,
          status: 'paid',
          type: 'incoming',
          createdAt: qrCode.createdAt,
          confirmedAt: new Date(),
          fee: 0,
        });
      }, 30000);
    }

    return qrCode;
  }

  async getQrCode(id: string): Promise<PixQrCodeResponse | null> {
    this.ensureInitialized();
    return this.qrCodes.get(id) || null;
  }

  async listQrCodes(options?: {
    limit?: number;
    status?: string;
  }): Promise<PixQrCodeResponse[]> {
    this.ensureInitialized();

    let filtered = Array.from(this.qrCodes.values());

    if (options?.status) {
      filtered = filtered.filter(qr => qr.status === options.status);
    }

    return filtered
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, options?.limit || 100);
  }

  async getBalance(): Promise<PixBalance> {
    this.ensureInitialized();
    return { ...this.currentBalance };
  }

  async processWebhook(event: PixWebhookEvent): Promise<PixTransaction | null> {
    this.ensureInitialized();

    // Mock webhook processing
    console.log('Processing mock webhook event:', event);

    // Simulate processing time
    await this.delay(200);

    return this.transactions.find(t => t.id === event.data.id) || null;
  }

  validateWebhookSignature(payload: string, signature: string): boolean {
    // Mock validation - always return true for development
    return true;
  }

  async getLimits(): Promise<{
    daily: number;
    monthly: number;
    perTransaction: number;
  }> {
    return {
      daily: 5000,
      monthly: 20000,
      perTransaction: 10000,
    };
  }

  getProviderName(): string {
    return 'Mock';
  }

  // Private helper methods
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('Mock PIX provider not initialized');
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private generateId(): string {
    return randomBytes(16).toString('hex');
  }

  private generateEndToEndId(): string {
    return 'E' + Date.now() + randomBytes(12).toString('hex').toUpperCase();
  }

  private generateMockQrCodeImage(): string {
    // Return a base64 encoded mock QR code image
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
  }

  private generateMockBrCode(request: PixQrCodeRequest): string {
    // Generate a mock BR Code format for PIX
    const parts = [
      'br.gov.bcb.pix',
      '01',
      '12',
      '01',
      '11',
      randomBytes(8).toString('hex').toUpperCase(),
      '05',
      request.amount.toFixed(2).replace('.', ''),
      request.description ? '02' + request.description.length.toString().padStart(2, '0') + request.description : '',
      '09' + request.recipientName.length.toString().padStart(2, '0') + request.recipientName,
      '14' + request.recipientKey.length.toString().padStart(2, '0') + request.recipientKey,
      '6304',
    ].filter(Boolean).join('');

    return parts + 'AABB'; // Mock CRC16
  }

  private calculateFee(amount: number): number {
    // Mock fee calculation: 0.99% for amounts > R$ 100
    if (amount > 100) {
      return Math.round(amount * 0.0099 * 100) / 100;
    }
    return 0;
  }

  private updateBalance(amount: number, type: 'incoming' | 'outgoing'): void {
    if (type === 'incoming') {
      this.currentBalance.available += amount;
      this.currentBalance.total += amount;
    } else {
      this.currentBalance.available -= amount;
      this.currentBalance.total -= amount;
    }
  }

  private async addSampleData(): Promise<void> {
    // Add some sample transactions for testing
    const sampleTransactions: PixTransaction[] = [
      {
        id: this.generateId(),
        endToEndId: this.generateEndToEndId(),
        amount: 150.00,
        senderKey: '12345678901',
        senderName: 'João Silva',
        recipientKey: '98765432100',
        recipientName: 'MEI Control',
        description: 'Pagamento de serviços',
        status: 'paid',
        type: 'incoming',
        createdAt: new Date(Date.now() - 86400000), // 1 day ago
        confirmedAt: new Date(Date.now() - 86400000 + 5000),
        fee: 0,
      },
      {
        id: this.generateId(),
        endToEndId: this.generateEndToEndId(),
        amount: 75.50,
        recipientKey: '45678901234',
        recipientName: 'Fornecedor XYZ',
        description: 'Compra de material',
        status: 'paid',
        type: 'outgoing',
        createdAt: new Date(Date.now() - 172800000), // 2 days ago
        confirmedAt: new Date(Date.now() - 172800000 + 3000),
        fee: 0.75,
      },
      {
        id: this.generateId(),
        endToEndId: this.generateEndToEndId(),
        amount: 200.00,
        senderKey: '78901234567',
        senderName: 'Maria Santos',
        recipientKey: '98765432100',
        recipientName: 'MEI Control',
        description: 'Consultoria',
        status: 'confirmed',
        type: 'incoming',
        createdAt: new Date(Date.now() - 3600000), // 1 hour ago
        confirmedAt: new Date(Date.now() - 3600000 + 2000),
        fee: 0,
      },
    ];

    this.transactions.push(...sampleTransactions);

    // Add sample QR codes
    const sampleQrCodes: PixQrCodeResponse[] = [
      {
        id: this.generateId(),
        qrCode: this.generateMockQrCodeImage(),
        brCode: this.generateMockBrCode({
          amount: 100,
          recipientName: 'MEI Control',
          recipientKey: '98765432100',
          description: 'Pagamento de fatura',
        }),
        status: 'active',
        amount: 100,
        recipientName: 'MEI Control',
        recipientKey: '98765432100',
        description: 'Pagamento de fatura',
        expiration: new Date(Date.now() + 86400000), // 24 hours from now
        singleUse: true,
        createdAt: new Date(Date.now() - 1800000), // 30 minutes ago
      },
      {
        id: this.generateId(),
        qrCode: this.generateMockQrCodeImage(),
        brCode: this.generateMockBrCode({
          amount: 50,
          recipientName: 'MEI Control',
          recipientKey: '98765432100',
          description: 'Doação',
        }),
        status: 'paid',
        amount: 50,
        recipientName: 'MEI Control',
        recipientKey: '98765432100',
        description: 'Doação',
        expiration: new Date(Date.now() + 86400000),
        singleUse: true,
        createdAt: new Date(Date.now() - 7200000), // 2 hours ago
      },
    ];

    sampleQrCodes.forEach(qr => this.qrCodes.set(qr.id, qr));
  }
}