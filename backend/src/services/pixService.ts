import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PixProviderFactory } from './pix/pixProviderFactory';
import { PixConfig } from './config/pixConfig';
import { CredentialStorage } from './secure/credentialStorage';

const prisma = new PrismaClient();

export interface PixKeyData {
  type: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  value: string;
  isDefault?: boolean;
}

export interface PixTransactionData {
  amount: number;
  description?: string;
  recipientName: string;
  recipientBank: string;
  type: 'sent' | 'received';
  pixKeyId?: string;
  scheduledFor?: Date;
}

export interface PixQRCodeData {
  amount: number;
  description?: string;
  pixKeyId: string;
  merchantName: string;
  merchantCity: string;
  expiresHours?: number;
}

export interface PixSettingsData {
  isEnabled?: boolean;
  defaultPixKey?: string;
  autoConfirmPayments?: boolean;
  generateQrCodes?: boolean;
  dailyLimit?: number;
  monthlyLimit?: number;
  notificationEnabled?: boolean;
}

class PixService {
  private async getProvider() {
    try {
      return await PixProviderFactory.getProvider();
    } catch (error) {
      console.error('Failed to get PIX provider:', error);
      throw new Error('PIX service temporarily unavailable');
    }
  }

  // PIX Keys Management
  async createPixKey(userId: string, keyData: PixKeyData) {
    // If setting as default, unset other defaults
    if (keyData.isDefault) {
      await prisma.pixKey.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return await prisma.pixKey.create({
      data: {
        userId,
        type: keyData.type,
        value: keyData.value,
        isDefault: keyData.isDefault || false,
      },
    });
  }

  async getPixKeys(userId: string) {
    return await prisma.pixKey.findMany({
      where: { userId },
      orderBy: { isDefault: 'desc' },
    });
  }

  async updatePixKey(id: string, userId: string, keyData: Partial<PixKeyData>) {
    // If setting as default, unset other defaults
    if (keyData.isDefault) {
      await prisma.pixKey.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return await prisma.pixKey.update({
      where: { id, userId },
      data: keyData,
    });
  }

  async deletePixKey(id: string, userId: string) {
    return await prisma.pixKey.delete({
      where: { id, userId },
    });
  }

  // PIX Transactions Management
  async createPixTransaction(userId: string, transactionData: PixTransactionData) {
    // Check limits
    await this.checkTransactionLimits(userId, transactionData.amount);

    const provider = await this.getProvider();
    const providerLimits = await provider.getLimits();

    // Validate against provider limits
    if (transactionData.amount > providerLimits.perTransaction) {
      throw new Error(`Valor da transação excede o limite máximo de R$ ${providerLimits.perTransaction.toFixed(2)}`);
    }

    let pixKey;
    if (transactionData.pixKeyId) {
      pixKey = await prisma.pixKey.findFirst({
        where: { id: transactionData.pixKeyId, userId },
      });
      if (!pixKey) {
        throw new Error('Chave PIX não encontrada');
      }
    }

    try {
      // Create transaction with provider
      const providerTransfer = await provider.createTransfer({
        amount: transactionData.amount,
        recipientKey: pixKey?.value || transactionData.recipientBank, // Use bank info if no key
        recipientName: transactionData.recipientName,
        description: transactionData.description,
        endToEndId: this.generateEndToEndId(),
      });

      // Store in database with provider reference
      const transaction = await prisma.pixTransaction.create({
        data: {
          userId,
          pixKeyId: transactionData.pixKeyId,
          amount: transactionData.amount,
          description: transactionData.description,
          recipientName: transactionData.recipientName,
          recipientBank: transactionData.recipientBank,
          endToEndId: providerTransfer.endToEndId,
          transactionId: providerTransfer.id,
          type: transactionData.type,
          scheduledFor: transactionData.scheduledFor,
          status: providerTransfer.status,
          completedAt: providerTransfer.confirmedAt || (transactionData.scheduledFor ? null : new Date()),
          fee: providerTransfer.fee,
        },
      });

      // Log for audit
      await this.logTransaction(userId, 'create', transaction, { provider: provider.getProviderName() });

      return transaction;
    } catch (error: any) {
      console.error('Failed to create PIX transaction with provider:', error);

      // Fallback to mock transaction if provider fails (for development)
      if (!PixConfig.isProduction()) {
        console.warn('Falling back to mock transaction due to provider failure');
        return await this.createFallbackTransaction(userId, transactionData);
      }

      throw new Error(`Falha ao criar transação PIX: ${error.message}`);
    }
  }

  private async createFallbackTransaction(userId: string, transactionData: PixTransactionData) {
    const endToEndId = this.generateEndToEndId();
    const transactionId = this.generateTransactionId();

    return await prisma.pixTransaction.create({
      data: {
        userId,
        pixKeyId: transactionData.pixKeyId,
        amount: transactionData.amount,
        description: transactionData.description,
        recipientName: transactionData.recipientName,
        recipientBank: transactionData.recipientBank,
        endToEndId,
        transactionId,
        type: transactionData.type,
        scheduledFor: transactionData.scheduledFor,
        status: transactionData.scheduledFor ? 'pending' : 'completed',
        completedAt: transactionData.scheduledFor ? null : new Date(),
        fee: this.calculateTransactionFee(transactionData.amount),
      },
    });
  }

  async getPixTransactions(userId: string, options?: {
    limit?: number;
    offset?: number;
    status?: string;
    type?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = { userId };

    if (options?.status) where.status = options.status;
    if (options?.type) where.type = options.type;
    if (options?.startDate || options?.endDate) {
      where.createdAt = {};
      if (options?.startDate) where.createdAt.gte = options.startDate;
      if (options?.endDate) where.createdAt.lte = options.endDate;
    }

    return await prisma.pixTransaction.findMany({
      where,
      include: {
        pixKey: true,
      },
      orderBy: { createdAt: 'desc' },
      take: options?.limit || 50,
      skip: options?.offset || 0,
    });
  }

  async getPixTransaction(id: string, userId: string) {
    return await prisma.pixTransaction.findFirst({
      where: { id, userId },
      include: {
        pixKey: true,
      },
    });
  }

  async updatePixTransactionStatus(id: string, userId: string, status: string) {
    const updateData: any = { status };
    
    if (status === 'completed') {
      updateData.completedAt = new Date();
    }

    return await prisma.pixTransaction.update({
      where: { id, userId },
      data: updateData,
    });
  }

  // PIX QR Codes Management
  async createPixQRCode(userId: string, qrData: PixQRCodeData) {
    const provider = await this.getProvider();

    // Get the PIX key
    const pixKey = await prisma.pixKey.findFirst({
      where: { id: qrData.pixKeyId, userId },
    });
    if (!pixKey) {
      throw new Error('Chave PIX não encontrada');
    }

    try {
      // Create QR Code with provider
      const providerQrCode = await provider.createQrCode({
        amount: qrData.amount,
        recipientName: qrData.merchantName,
        recipientKey: pixKey.value,
        description: qrData.description,
        expiration: (qrData.expiresHours || 24) * 3600, // Convert hours to seconds
        singleUse: true,
      });

      // Store in database with provider reference
      const qrCode = await prisma.pixQRCode.create({
        data: {
          userId,
          pixKeyId: qrData.pixKeyId,
          amount: qrData.amount,
          description: qrData.description,
          merchantName: qrData.merchantName,
          merchantCity: qrData.merchantCity,
          txid: providerQrCode.id,
          qrCodeData: providerQrCode.brCode,
          qrCodeImage: providerQrCode.qrCode,
          expiresAt: providerQrCode.expiration,
        },
      });

      // Log for audit
      await this.logQrCode(userId, 'create', qrCode, { provider: provider.getProviderName() });

      return qrCode;
    } catch (error: any) {
      console.error('Failed to create PIX QR Code with provider:', error);

      // Fallback to mock QR code if provider fails (for development)
      if (!PixConfig.isProduction()) {
        console.warn('Falling back to mock QR code due to provider failure');
        return await this.createFallbackQrCode(userId, qrData, pixKey);
      }

      throw new Error(`Falha ao criar QR Code PIX: ${error.message}`);
    }
  }

  private async createFallbackQrCode(userId: string, qrData: PixQRCodeData, pixKey: any) {
    const txid = this.generateTxid();
    const qrCodeData = this.generateQRCodeData(txid, qrData);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + (qrData.expiresHours || 24));

    return await prisma.pixQRCode.create({
      data: {
        userId,
        pixKeyId: qrData.pixKeyId,
        amount: qrData.amount,
        description: qrData.description,
        merchantName: qrData.merchantName,
        merchantCity: qrData.merchantCity,
        txid,
        qrCodeData,
        expiresAt,
      },
    });
  }

  async getPixQRCodes(userId: string) {
    return await prisma.pixQRCode.findMany({
      where: { userId },
      include: {
        pixKey: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markQRCodeAsUsed(id: string, userId: string) {
    return await prisma.pixQRCode.update({
      where: { id, userId },
      data: { isUsed: true },
    });
  }

  // PIX Settings Management
  async getPixSettings(userId: string) {
    let settings = await prisma.pixSettings.findUnique({
      where: { userId },
    });

    if (!settings) {
      settings = await this.createDefaultPixSettings(userId);
    }

    return settings;
  }

  async updatePixSettings(userId: string, settingsData: PixSettingsData) {
    const existingSettings = await prisma.pixSettings.findUnique({
      where: { userId },
    });

    if (existingSettings) {
      return await prisma.pixSettings.update({
        where: { userId },
        data: settingsData,
      });
    } else {
      return await this.createDefaultPixSettings(userId, settingsData);
    }
  }

  private async createDefaultPixSettings(userId: string, overrides?: PixSettingsData) {
    return await prisma.pixSettings.create({
      data: {
        userId,
        isEnabled: true,
        autoConfirmPayments: false,
        generateQrCodes: true,
        dailyLimit: 1000,
        monthlyLimit: 5000,
        notificationEnabled: true,
        ...overrides,
      },
    });
  }

  // PIX Limits and Statistics
  async getPixLimits(userId: string) {
    const settings = await this.getPixSettings(userId);
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const dailyTransactions = await prisma.pixTransaction.aggregate({
      where: {
        userId,
        createdAt: { gte: startOfDay },
        status: 'completed',
      },
      _sum: { amount: true },
    });

    const monthlyTransactions = await prisma.pixTransaction.aggregate({
      where: {
        userId,
        createdAt: { gte: startOfMonth },
        status: 'completed',
      },
      _sum: { amount: true },
    });

    const dailyUsed = Number(dailyTransactions._sum.amount || 0);
    const monthlyUsed = Number(monthlyTransactions._sum.amount || 0);

    return {
      dailyLimit: Number(settings.dailyLimit),
      monthlyLimit: Number(settings.monthlyLimit),
      dailyUsed,
      monthlyUsed,
      remainingDaily: Number(settings.dailyLimit) - dailyUsed,
      remainingMonthly: Number(settings.monthlyLimit) - monthlyUsed,
    };
  }

  async getPixStats(userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const transactions = await prisma.pixTransaction.findMany({
      where: {
        userId,
        createdAt: { gte: startOfMonth },
      },
      include: { pixKey: true },
    });

    const received = transactions
      .filter(t => t.type === 'received')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const sent = transactions
      .filter(t => t.type === 'sent')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalTransactions = transactions.length;
    const averageTransaction = totalTransactions > 0 ? (received + sent) / totalTransactions : 0;

    // Find most used key
    const keyUsage = transactions.reduce((acc, t) => {
      if (t.pixKeyId) {
        acc[t.pixKeyId] = (acc[t.pixKeyId] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    const mostUsedKeyId = Object.entries(keyUsage)
      .sort(([,a], [,b]) => b - a)[0]?.[0];

    const mostUsedKey = mostUsedKeyId 
      ? await prisma.pixKey.findUnique({ where: { id: mostUsedKeyId } })
      : null;

    return {
      totalReceived: received,
      totalSent: sent,
      totalTransactions,
      averageTransaction,
      mostUsedKey,
    };
  }

  // Helper Methods
  private async checkTransactionLimits(userId: string, amount: number) {
    const limits = await this.getPixLimits(userId);

    if (amount > limits.remainingDaily) {
      throw new Error('Limite diário de PIX excedido');
    }

    if (amount > limits.remainingMonthly) {
      throw new Error('Limite mensal de PIX excedido');
    }
  }

  private calculateTransactionFee(amount: number): number {
    // Platform fee calculation (e.g., 0.99% for amounts > R$ 100, free otherwise)
    if (amount > 100) {
      return Math.round(amount * 0.0099 * 100) / 100;
    }
    return 0;
  }

  private generateEndToEndId(): string {
    return randomBytes(20).toString('hex').toUpperCase();
  }

  private generateTransactionId(): string {
    return 'PIX' + Date.now() + randomBytes(4).toString('hex').toUpperCase();
  }

  private generateTxid(): string {
    return Date.now().toString() + randomBytes(8).toString('hex').toUpperCase();
  }

  private generateQRCodeData(txid: string, qrData: PixQRCodeData): string {
    // Simplified BR Code format for PIX
    const payload = [
      'br.gov.bcb.pix', // Merchant account
      '01', // Static QR Code version
      '12', // Merchant account information
      '01', // Account domain
      '11', // Account type
      txid, // Transaction ID
      '05', // Amount
      qrData.amount.toFixed(2).replace('.', ''), // Amount in cents
      qrData.description ? '02' + qrData.description.length.toString().padStart(2, '0') + qrData.description : '', // Description
      qrData.merchantName ? '09' + qrData.merchantName.length.toString().padStart(2, '0') + qrData.merchantName : '', // Merchant name
      qrData.merchantCity ? '10' + qrData.merchantCity.length.toString().padStart(2, '0') + qrData.merchantCity : '', // Merchant city
      '6304', // CRC16 placeholder
    ].filter(Boolean).join('');

    // Calculate CRC16 (simplified)
    const crc = this.calculateCRC16(payload + '6304');
    return payload + crc;
  }

  private calculateCRC16(data: string): string {
    // Simplified CRC16 calculation
    let crc = 0xFFFF;
    for (let i = 0; i < data.length; i++) {
      crc ^= data.charCodeAt(i);
      for (let j = 0; j < 8; j++) {
        if (crc & 0x0001) {
          crc = (crc >> 1) ^ 0xA001;
        } else {
          crc = crc >> 1;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  // Audit Logging Methods
  private async logTransaction(userId: string, action: string, transaction: any, metadata?: any) {
    try {
      const auditLog = {
        userId,
        action: `pix_transaction_${action}`,
        resourceType: 'pix_transaction',
        resourceId: transaction.id,
        details: {
          amount: transaction.amount,
          type: transaction.type,
          status: transaction.status,
          recipientName: transaction.recipientName,
          endToEndId: transaction.endToEndId,
          ...metadata,
        },
        ipAddress: metadata?.ipAddress,
        userAgent: metadata?.userAgent,
        timestamp: new Date(),
      };

      // Store audit log (could be sent to external service or stored in database)
      console.log('PIX Transaction Audit:', CredentialStorage.redactSensitive(auditLog));
    } catch (error) {
      console.error('Failed to log transaction audit:', error);
    }
  }

  private async logQrCode(userId: string, action: string, qrCode: any, metadata?: any) {
    try {
      const auditLog = {
        userId,
        action: `pix_qrcode_${action}`,
        resourceType: 'pix_qrcode',
        resourceId: qrCode.id,
        details: {
          amount: qrCode.amount,
          merchantName: qrCode.merchantName,
          txid: qrCode.txid,
          expiresAt: qrCode.expiresAt,
          ...metadata,
        },
        ipAddress: metadata?.ipAddress,
        userAgent: metadata?.userAgent,
        timestamp: new Date(),
      };

      console.log('PIX QR Code Audit:', CredentialStorage.redactSensitive(auditLog));
    } catch (error) {
      console.error('Failed to log QR code audit:', error);
    }
  }

  // Webhook Processing
  async processWebhookEvent(userId: string, event: any): Promise<boolean> {
    try {
      const provider = await this.getProvider();

      // Validate webhook signature
      if (!provider.validateWebhookSignature(event.payload, event.signature)) {
        console.error('Invalid webhook signature');
        return false;
      }

      // Process the event with provider
      const processedTransaction = await provider.processWebhook(event);

      if (processedTransaction) {
        // Update our database with the new transaction status
        const existingTransaction = await prisma.pixTransaction.findFirst({
          where: {
            endToEndId: processedTransaction.endToEndId,
            OR: [
              { transactionId: processedTransaction.id },
              { endToEndId: processedTransaction.endToEndId },
            ],
          },
        });

        if (existingTransaction) {
          await prisma.pixTransaction.update({
            where: { id: existingTransaction.id },
            data: {
              status: processedTransaction.status,
              completedAt: processedTransaction.confirmedAt,
            },
          });

          // Log the webhook processing
          await this.logTransaction(userId, 'webhook_update', {
            ...existingTransaction,
            status: processedTransaction.status,
          }, { webhookEvent: event.type });

          console.log(`Updated transaction ${existingTransaction.id} status to ${processedTransaction.status}`);
        } else {
          // New transaction from webhook (incoming payment)
          await prisma.pixTransaction.create({
            data: {
              userId,
              amount: processedTransaction.amount,
              description: processedTransaction.description,
              recipientName: processedTransaction.recipientName,
              recipientBank: processedTransaction.recipientKey,
              endToEndId: processedTransaction.endToEndId,
              transactionId: processedTransaction.id,
              type: processedTransaction.type,
              status: processedTransaction.status,
              completedAt: processedTransaction.confirmedAt,
              fee: processedTransaction.fee,
            },
          });

          // Log the new transaction
          await this.logTransaction(userId, 'webhook_create', processedTransaction, { webhookEvent: event.type });

          console.log(`Created new transaction from webhook: ${processedTransaction.id}`);
        }

        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to process webhook event:', error);
      return false;
    }
  }

  // Transaction Status Synchronization
  async syncTransactionStatus(userId: string, transactionId: string): Promise<boolean> {
    try {
      const provider = await this.getProvider();
      const transaction = await prisma.pixTransaction.findFirst({
        where: { id: transactionId, userId },
      });

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      // Get latest status from provider
      const providerTransaction = await provider.getTransfer(transaction.transactionId);

      if (providerTransaction && providerTransaction.status !== transaction.status) {
        // Update local status
        await prisma.pixTransaction.update({
          where: { id: transactionId },
          data: {
            status: providerTransaction.status,
            completedAt: providerTransaction.confirmedAt,
          },
        });

        // Log the status change
        await this.logTransaction(userId, 'status_sync', {
          ...transaction,
          oldStatus: transaction.status,
          newStatus: providerTransaction.status,
        });

        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to sync transaction status:', error);
      return false;
    }
  }

  // Balance Information
  async getPixBalance(userId: string): Promise<{
    available: number;
    totalReceived: number;
    totalSent: number;
    pending: number;
  }> {
    try {
      const provider = await this.getProvider();
      const providerBalance = await provider.getBalance();

      // Get local statistics
      const stats = await this.getPixStats(userId);

      return {
        available: providerBalance.available,
        totalReceived: stats.totalReceived,
        totalSent: stats.totalSent,
        pending: providerBalance.blocked,
      };
    } catch (error) {
      console.error('Failed to get PIX balance:', error);
      // Fallback to local statistics only
      const stats = await this.getPixStats(userId);
      return {
        available: stats.totalReceived - stats.totalSent,
        totalReceived: stats.totalReceived,
        totalSent: stats.totalSent,
        pending: 0,
      };
    }
  }

  // Provider Information
  async getProviderInfo(): Promise<{
    name: string;
    available: boolean;
    limits: {
      daily: number;
      monthly: number;
      perTransaction: number;
    };
    environment: string;
  }> {
    const config = PixConfig.getConfig();
    const providerInfo = await PixProviderFactory.getProviderInfo();

    return {
      name: providerInfo.name,
      available: providerInfo.available,
      limits: providerInfo.limits || {
        daily: config.limits.dailyLimit,
        monthly: config.limits.monthlyLimit,
        perTransaction: config.limits.maxAmount,
      },
      environment: config.environment,
    };
  }
}

export const pixService = new PixService();