import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, TransactionFormData, TransactionSummary } from '@/types/transaction';
import { Invoice } from '@/types/invoice';
import { PixKey, PixTransaction, PixQRCode } from '@/types/pix';
import { AIInsight } from '@/types/insights';

// Base interfaces for local storage
interface StoredEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredTransaction extends StoredEntity, Omit<Transaction, 'createdAt' | 'updatedAt'> {}

interface StoredInvoice extends StoredEntity, Omit<Invoice, 'createdAt' | 'updatedAt'> {}

interface StoredPixKey extends StoredEntity, Omit<PixKey, 'createdAt' | 'updatedAt'> {}

interface StoredPixTransaction extends StoredEntity, Omit<PixTransaction, 'createdAt' | 'updatedAt'> {}

interface StoredPixQRCode extends StoredEntity, Omit<PixQRCode, 'createdAt' | 'updatedAt'> {}

interface StoredAIInsight extends StoredEntity, Omit<AIInsight, 'createdAt'> {}

class LocalDataService {
  private static instance: LocalDataService;
  
  // Storage keys
  private readonly KEYS = {
    TRANSACTIONS: 'transactions',
    INVOICES: 'invoices',
    PIX_KEYS: 'pix_keys',
    PIX_TRANSACTIONS: 'pix_transactions',
    PIX_QR_CODES: 'pix_qr_codes',
    AI_INSIGHTS: 'ai_insights',
  };

  static getInstance(): LocalDataService {
    if (!LocalDataService.instance) {
      LocalDataService.instance = new LocalDataService();
    }
    return LocalDataService.instance;
  }

  // Generate unique ID
  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get current timestamp
  private now(): string {
    return new Date().toISOString();
  }

  // Generic methods for CRUD operations
  private async getEntities<T>(key: string): Promise<T[]> {
    try {
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error(`Error getting entities from ${key}:`, error);
      return [];
    }
  }

  private async saveEntities<T>(key: string, entities: T[]): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(entities));
    } catch (error) {
      console.error(`Error saving entities to ${key}:`, error);
      throw error;
    }
  }

  // Transaction methods
  async getTransactions(filters?: {
    type?: 'income' | 'expense';
    category?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<Transaction[]> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);
    
    let filtered = transactions;
    
    if (filters?.type) {
      filtered = filtered.filter(t => t.type === filters.type);
    }
    
    if (filters?.category) {
      filtered = filtered.filter(t => t.category === filters.category);
    }
    
    if (filters?.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter(t => new Date(t.date) >= startDate);
    }
    
    if (filters?.endDate) {
      const endDate = new Date(filters.endDate);
      filtered = filtered.filter(t => new Date(t.date) <= endDate);
    }
    
    // Sort by date (newest first)
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async getTransaction(id: string): Promise<Transaction | null> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);
    return transactions.find(t => t.id === id) || null;
  }

  async createTransaction(data: TransactionFormData): Promise<Transaction> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);
    
    const newTransaction: StoredTransaction = {
      id: this.generateId(),
      userId: 'current_user', // Simplified user ID
      type: data.type,
      amount: Number(data.amount),
      category: data.category,
      description: data.description,
      date: data.date,
      paymentMethod: data.paymentMethod,
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    transactions.push(newTransaction);
    await this.saveEntities(this.KEYS.TRANSACTIONS, transactions);
    
    return newTransaction;
  }

  async updateTransaction(id: string, data: Partial<TransactionFormData>): Promise<Transaction> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);
    const index = transactions.findIndex(t => t.id === id);
    
    if (index === -1) {
      throw new Error('Transaction not found');
    }
    
    transactions[index] = {
      ...transactions[index],
      ...data,
      amount: data.amount !== undefined ? Number(data.amount) : transactions[index].amount,
      updatedAt: this.now(),
    };
    
    await this.saveEntities(this.KEYS.TRANSACTIONS, transactions);
    return transactions[index];
  }

  async deleteTransaction(id: string): Promise<void> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);
    const filtered = transactions.filter(t => t.id !== id);
    await this.saveEntities(this.KEYS.TRANSACTIONS, filtered);
  }

  async getTransactionSummary(filters?: {
    startDate?: string;
    endDate?: string;
  }): Promise<TransactionSummary> {
    const transactions = await this.getTransactions(filters);
    
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const expense = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    const balance = income - expense;
    
    return {
      totalIncome: income,
      totalExpense: expense,
      balance,
      transactionCount: transactions.length,
    };
  }

  // Invoice methods
  async getInvoices(): Promise<Invoice[]> {
    return this.getEntities<StoredInvoice>(this.KEYS.INVOICES);
  }

  async getInvoice(id: string): Promise<Invoice | null> {
    const invoices = await this.getInvoices();
    return invoices.find(i => i.id === id) || null;
  }

  async createInvoice(data: Omit<Invoice, 'id' | 'createdAt'>): Promise<Invoice> {
    const invoices = await this.getEntities<StoredInvoice>(this.KEYS.INVOICES);
    
    const newInvoice: StoredInvoice = {
      ...data,
      id: this.generateId(),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    invoices.push(newInvoice);
    await this.saveEntities(this.KEYS.INVOICES, invoices);
    
    return newInvoice;
  }

  async updateInvoice(id: string, data: Partial<Invoice>): Promise<Invoice> {
    const invoices = await this.getEntities<StoredInvoice>(this.KEYS.INVOICES);
    const index = invoices.findIndex(i => i.id === id);
    
    if (index === -1) {
      throw new Error('Invoice not found');
    }
    
    invoices[index] = {
      ...invoices[index],
      ...data,
      updatedAt: this.now(),
    };
    
    await this.saveEntities(this.KEYS.INVOICES, invoices);
    return invoices[index];
  }

  async deleteInvoice(id: string): Promise<void> {
    const invoices = await this.getEntities<StoredInvoice>(this.KEYS.INVOICES);
    const filtered = invoices.filter(i => i.id !== id);
    await this.saveEntities(this.KEYS.INVOICES, filtered);
  }

  // Pix methods
  async getPixKeys(): Promise<PixKey[]> {
    return this.getEntities<StoredPixKey>(this.KEYS.PIX_KEYS);
  }

  async createPixKey(data: Omit<PixKey, 'id' | 'createdAt' | 'updatedAt'>): Promise<PixKey> {
    const pixKeys = await this.getEntities<StoredPixKey>(this.KEYS.PIX_KEYS);
    
    const newPixKey: StoredPixKey = {
      ...data,
      id: this.generateId(),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    pixKeys.push(newPixKey);
    await this.saveEntities(this.KEYS.PIX_KEYS, pixKeys);
    
    return newPixKey;
  }

  async getPixTransactions(): Promise<PixTransaction[]> {
    return this.getEntities<StoredPixTransaction>(this.KEYS.PIX_TRANSACTIONS);
  }

  async createPixTransaction(data: Omit<PixTransaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<PixTransaction> {
    const transactions = await this.getEntities<StoredPixTransaction>(this.KEYS.PIX_TRANSACTIONS);
    
    const newTransaction: StoredPixTransaction = {
      ...data,
      id: this.generateId(),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    transactions.push(newTransaction);
    await this.saveEntities(this.KEYS.PIX_TRANSACTIONS, transactions);
    
    return newTransaction;
  }

  async getPixQRCodes(): Promise<PixQRCode[]> {
    return this.getEntities<StoredPixQRCode>(this.KEYS.PIX_QR_CODES);
  }

  async createPixQRCode(data: Omit<PixQRCode, 'id' | 'createdAt'>): Promise<PixQRCode> {
    const qrCodes = await this.getEntities<StoredPixQRCode>(this.KEYS.PIX_QR_CODES);
    
    const newQRCode: StoredPixQRCode = {
      ...data,
      id: this.generateId(),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    qrCodes.push(newQRCode);
    await this.saveEntities(this.KEYS.PIX_QR_CODES, qrCodes);
    
    return newQRCode;
  }

  // AI Insights methods
  async getAIInsights(): Promise<AIInsight[]> {
    return this.getEntities<StoredAIInsight>(this.KEYS.AI_INSIGHTS);
  }

  async createAIInsight(data: Omit<AIInsight, 'id' | 'createdAt'>): Promise<AIInsight> {
    const insights = await this.getEntities<StoredAIInsight>(this.KEYS.AI_INSIGHTS);
    
    const newInsight: StoredAIInsight = {
      ...data,
      id: this.generateId(),
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    
    insights.push(newInsight);
    await this.saveEntities(this.KEYS.AI_INSIGHTS, insights);
    
    return newInsight;
  }

  async updateAIInsight(id: string, data: Partial<AIInsight>): Promise<AIInsight> {
    const insights = await this.getEntities<StoredAIInsight>(this.KEYS.AI_INSIGHTS);
    const index = insights.findIndex(i => i.id === id);
    
    if (index === -1) {
      throw new Error('AI Insight not found');
    }
    
    insights[index] = {
      ...insights[index],
      ...data,
    };
    
    await this.saveEntities(this.KEYS.AI_INSIGHTS, insights);
    return insights[index];
  }

  // Utility methods
  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(this.KEYS));
    } catch (error) {
      console.error('Error clearing all data:', error);
      throw error;
    }
  }

  async exportData(): Promise<string> {
    const data = {
      transactions: await this.getTransactions(),
      invoices: await this.getInvoices(),
      pixKeys: await this.getPixKeys(),
      pixTransactions: await this.getPixTransactions(),
      pixQRCodes: await this.getPixQRCodes(),
      aiInsights: await this.getAIInsights(),
      exportedAt: this.now(),
    };
    
    return JSON.stringify(data, null, 2);
  }

  async importData(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);
      
      if (data.transactions) {
        await this.saveEntities(this.KEYS.TRANSACTIONS, data.transactions);
      }
      if (data.invoices) {
        await this.saveEntities(this.KEYS.INVOICES, data.invoices);
      }
      if (data.pixKeys) {
        await this.saveEntities(this.KEYS.PIX_KEYS, data.pixKeys);
      }
      if (data.pixTransactions) {
        await this.saveEntities(this.KEYS.PIX_TRANSACTIONS, data.pixTransactions);
      }
      if (data.pixQRCodes) {
        await this.saveEntities(this.KEYS.PIX_QR_CODES, data.pixQRCodes);
      }
      if (data.aiInsights) {
        await this.saveEntities(this.KEYS.AI_INSIGHTS, data.aiInsights);
      }
    } catch (error) {
      console.error('Error importing data:', error);
      throw error;
    }
  }

  // Initialize with sample data
  async initializeSampleData(): Promise<void> {
    const hasData = (await this.getTransactions()).length > 0;
    
    if (!hasData) {
      // Sample transactions
      const sampleTransactions = [
        {
          type: 'income' as const,
          amount: '5000',
          category: 'Serviços',
          description: 'Projeto de desenvolvimento',
          date: new Date().toISOString(),
          paymentMethod: 'PIX',
        },
        {
          type: 'expense' as const,
          amount: '1200',
          category: 'Aluguel',
          description: 'Aluguel do escritório',
          date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          paymentMethod: 'Transferência',
        },
        {
          type: 'income' as const,
          amount: '2500',
          category: 'Consultoria',
          description: 'Consultoria em TI',
          date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
          paymentMethod: 'PIX',
        },
      ];

      for (const transaction of sampleTransactions) {
        await this.createTransaction(transaction);
      }
    }
  }
}

export default LocalDataService;