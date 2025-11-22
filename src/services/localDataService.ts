import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, TransactionFormData, TransactionSummary } from '@/types/transaction';
import { Invoice } from '@/types/invoice';
import { PixKey, PixTransaction, PixQRCode } from '@/types/pix';
import { NFE, NFEConfig, NFETemplate } from '@/types/nfe';
// import { AIInsight } from '@/types/insights';
import { Budget, FinancialGoal, BudgetAlert, BudgetAnalytics } from '@/types/budget';
import { TransactionCategory, TransactionRule, CategorizationResult } from '@/store/api/categorizationApi';
import {
  CashFlowPrediction,
  ExpenseAnomaly,
  RevenueForecast,
  SmartRecommendation,
  FinancialHealthScore,
  SpendingPattern
} from '@/types/analytics';
import { AIInsight } from '@/types/insights';
import { RecurringInvoiceTemplate, AdvancedInvoice, InvoiceAnalytics } from '@/store/api/advancedInvoiceApi';
import { BankAccount, BankTransaction, BankSync, TransferRequest, BankAnalytics } from '@/store/api/bankIntegrationApi';
import AIInsightsService from './aiInsightsService';

// Base interfaces for local storage
interface StoredEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredTransaction extends StoredEntity, Omit<Transaction, 'createdAt' | 'updatedAt'> { }

interface StoredInvoice extends StoredEntity, Omit<Invoice, 'createdAt' | 'updatedAt'> { }

interface StoredPixKey extends StoredEntity, Omit<PixKey, 'createdAt' | 'updatedAt'> { }

interface StoredPixTransaction extends StoredEntity, Omit<PixTransaction, 'createdAt' | 'updatedAt'> { }

interface StoredPixQRCode extends StoredEntity, Omit<PixQRCode, 'createdAt' | 'updatedAt'> { }

interface StoredAIInsight extends StoredEntity, Omit<AIInsight, 'createdAt'> { }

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
    BUDGETS: 'budgets',
    GOALS: 'goals',
    CATEGORIES: 'categories',
    RULES: 'rules',
    RECURRING_TEMPLATES: 'recurring_templates',
    ADVANCED_INVOICES: 'advanced_invoices',
    BANK_ACCOUNTS: 'bank_accounts',
    BANK_TRANSACTIONS: 'bank_transactions',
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
    paymentMethod?: string;
    startDate?: string;
    endDate?: string;
    minAmount?: number;
    maxAmount?: number;
  }): Promise<Transaction[]> {
    const transactions = await this.getEntities<StoredTransaction>(this.KEYS.TRANSACTIONS);

    let filtered = transactions;

    if (filters?.type) {
      filtered = filtered.filter(t => t.type === filters.type);
    }

    if (filters?.category) {
      filtered = filtered.filter(t => t.category === filters.category);
    }

    if (filters?.paymentMethod) {
      filtered = filtered.filter(t => t.paymentMethod === filters.paymentMethod);
    }

    if (filters?.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter(t => new Date(t.date) >= startDate);
    }

    if (filters?.endDate) {
      const endDate = new Date(filters.endDate);
      filtered = filtered.filter(t => new Date(t.date) <= endDate);
    }

    if (filters?.minAmount !== undefined) {
      filtered = filtered.filter(t => t.amount >= filters.minAmount!);
    }

    if (filters?.maxAmount !== undefined) {
      filtered = filtered.filter(t => t.amount <= filters.maxAmount!);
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

  async createPixTransaction(data: any): Promise<PixTransaction> {
    const transactions = await this.getEntities<StoredPixTransaction>(this.KEYS.PIX_TRANSACTIONS);

    const newTransaction: StoredPixTransaction = {
      ...data,
      id: this.generateId(),
      userId: 'current_user',
      status: 'completed',
      endToEndId: `E${Date.now()}`,
      transactionId: `TX${Date.now()}`,
      fee: 0,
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

  async createPixQRCode(data: any): Promise<PixQRCode> {
    const qrCodes = await this.getEntities<StoredPixQRCode>(this.KEYS.PIX_QR_CODES);

    const newQRCode: StoredPixQRCode = {
      ...data,
      id: this.generateId(),
      userId: 'current_user',
      txid: `TXID${Date.now()}`,
      qrCodeData: `00020126580014BR.GOV.BCB.PIX0136${this.generateId()}520400005303986540510.005802BR5913Gustavo Anjos6008Brasilia62070503***6304`,
      expiresAt: new Date(Date.now() + (data.expiresHours || 24) * 60 * 60 * 1000).toISOString(),
      isUsed: false,
      createdAt: this.now(),
      updatedAt: this.now(),
    };

    qrCodes.push(newQRCode);
    await this.saveEntities(this.KEYS.PIX_QR_CODES, qrCodes);

    return newQRCode;
  }

  async markQRCodeAsUsed(id: string): Promise<void> {
    const qrCodes = await this.getEntities<StoredPixQRCode>(this.KEYS.PIX_QR_CODES);
    const index = qrCodes.findIndex(q => q.id === id);
    if (index !== -1) {
      // In a real app we would mark it as used, but for now just keeping it
      // or we could add a 'status' field to PixQRCode type if it existed
    }
  }

  async updatePixKey(id: string, data: Partial<PixKey>): Promise<PixKey> {
    const keys = await this.getEntities<StoredPixKey>(this.KEYS.PIX_KEYS);
    const index = keys.findIndex(k => k.id === id);
    if (index === -1) throw new Error('Pix Key not found');

    keys[index] = { ...keys[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.PIX_KEYS, keys);
    return keys[index];
  }

  async deletePixKey(id: string): Promise<void> {
    const keys = await this.getEntities<StoredPixKey>(this.KEYS.PIX_KEYS);
    const filtered = keys.filter(k => k.id !== id);
    await this.saveEntities(this.KEYS.PIX_KEYS, filtered);
  }

  async getPixTransaction(id: string): Promise<PixTransaction | null> {
    const transactions = await this.getEntities<StoredPixTransaction>(this.KEYS.PIX_TRANSACTIONS);
    return transactions.find(t => t.id === id) || null;
  }

  async updatePixTransactionStatus(id: string, status: string): Promise<PixTransaction> {
    const transactions = await this.getEntities<StoredPixTransaction>(this.KEYS.PIX_TRANSACTIONS);
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Transaction not found');

    transactions[index] = { ...transactions[index], status: status as any, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.PIX_TRANSACTIONS, transactions);
    return transactions[index];
  }

  async getPixSettings(): Promise<any> {
    // Mock settings
    return {
      defaultKeyId: null,
      dailyLimit: 5000,
      nightlyLimit: 1000,
    };
  }

  async updatePixSettings(settings: any): Promise<any> {
    // Mock update
    return settings;
  }

  async getPixLimits(): Promise<any> {
    return {
      dailyLimit: 5000,
      monthlyLimit: 50000,
      dailyUsed: 0,
      monthlyUsed: 0,
      remainingDaily: 5000,
      remainingMonthly: 50000,
    };
  }

  async getPixStats(): Promise<any> {
    return {
      totalSent: 0,
      totalReceived: 0,
      countSent: 0,
      countReceived: 0,
    };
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
    await this.saveEntities(this.KEYS.AI_INSIGHTS, insights);
    return insights[index];
  }

  // NFE Methods
  async getNFEs(): Promise<NFE[]> {
    // In this mock, we'll treat invoices as NFEs or fetch from a specific NFE key if separate
    // For now, let's assume they are stored in KEYS.NFES if that exists, or we can use invoices
    // Looking at KEYS, we might need to add NFES key if not present, or use INVOICES
    // Let's check KEYS first. Assuming KEYS.NFES exists or we add it.
    // Actually, let's just return invoices cast as NFEs for now as per getNFE implementation
    const invoices = await this.getInvoices();
    return invoices as unknown as NFE[];
  }

  async getNFE(id: string): Promise<Invoice | null> {
    // Reusing invoice as NFE for simplicity in this mock
    return this.getInvoice(id);
  }

  async generateNFE(id: string): Promise<any> {
    const invoice = await this.getInvoice(id);
    if (!invoice) throw new Error('Invoice not found');

    return {
      invoice,
      nfe: {
        number: `NFE-${Date.now()}`,
        verificationCode: Math.random().toString(36).substring(7).toUpperCase(),
        xmlUrl: 'https://example.com/nfe.xml',
        pdfUrl: 'https://example.com/nfe.pdf',
      }
    };
  }

  async cancelNFE(id: string, justification: string): Promise<AdvancedInvoice> {
    const invoice = await this.getAdvancedInvoice(id);
    if (!invoice) throw new Error('Invoice not found');

    const updatedInvoice: AdvancedInvoice = {
      ...invoice,
      status: 'cancelled',
      nfe: invoice.nfe ? {
        ...invoice.nfe,
        status: 'cancelled',
        cancellationReason: justification
      } : undefined
    };

    await this.updateAdvancedInvoice(id, updatedInvoice);
    return updatedInvoice;
  }

  async getNFEStatus(id: string): Promise<any> {
    return {
      invoice: await this.getInvoice(id),
      nfeStatus: {
        status: 'authorized',
        authorized: true,
      }
    };
  }

  async getNFEStats(period?: string): Promise<any> {
    return {
      totalIssued: 10,
      totalAmount: 15000,
      totalCanceled: 1,
    };
  }

  async validateRecipient(data: any): Promise<any> {
    return {
      valid: true,
      name: data.name,
      address: 'Rua Exemplo, 123',
    };
  }

  async generatePDF(id: string): Promise<any> {
    return { pdfUrl: 'https://example.com/nfe.pdf' };
  }

  async sendByEmail(id: string, email: string): Promise<void> {
    // Mock send
  }

  async getNFETemplates(): Promise<any[]> {
    return [
      { id: '1', name: 'Padrão de Serviços', description: 'Template padrão para serviços' }
    ];
  }

  async getNFEConfig(): Promise<any> {
    return {
      environment: 'production',
      certificateId: 'cert_123',
      serie: '1',
      nextNumber: 100,
    };
  }

  async updateNFEConfig(data: any): Promise<any> {
    return data;
  }

  // Tax Methods
  async getTaxCalculations(): Promise<any[]> {
    return [
      {
        id: 'tax_1',
        period: '2025-10',
        dasAmount: 75.90,
        status: 'pending',
        dueDate: '2025-11-20',
      }
    ];
  }

  async calculateTax(period: string): Promise<any> {
    return {
      taxCalculation: {
        id: `tax_${Date.now()}`,
        period,
        dasAmount: 75.90,
        status: 'pending',
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      },
      totalRevenue: 5000,
      effectiveRate: 0.0,
      commerceRate: 0.0,
      industryRate: 0.0,
      servicesRate: 0.0,
    };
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

  // Budget Methods
  async getBudgets(): Promise<Budget[]> {
    return this.getEntities<Budget>(this.KEYS.BUDGETS);
  }

  async getBudget(id: string): Promise<Budget | null> {
    const budgets = await this.getBudgets();
    return budgets.find(b => b.id === id) || null;
  }

  async createBudget(data: any): Promise<Budget> {
    const budgets = await this.getBudgets();
    const newBudget: Budget = {
      ...data,
      id: this.generateId(),
      spent: 0,
      remaining: data.amount,
      percentage: 0,
      status: 'on_track',
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    budgets.push(newBudget);
    await this.saveEntities(this.KEYS.BUDGETS, budgets);
    return newBudget;
  }

  async updateBudget(id: string, data: any): Promise<Budget> {
    const budgets = await this.getBudgets();
    const index = budgets.findIndex(b => b.id === id);
    if (index === -1) throw new Error('Budget not found');
    budgets[index] = { ...budgets[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.BUDGETS, budgets);
    return budgets[index];
  }

  async deleteBudget(id: string): Promise<void> {
    const budgets = await this.getBudgets();
    const filtered = budgets.filter(b => b.id !== id);
    await this.saveEntities(this.KEYS.BUDGETS, filtered);
  }

  async getBudgetProgress(id: string): Promise<any[]> {
    return [];
  }

  async getGoals(): Promise<FinancialGoal[]> {
    return this.getEntities<FinancialGoal>(this.KEYS.GOALS);
  }

  async getGoal(id: string): Promise<FinancialGoal | null> {
    const goals = await this.getGoals();
    return goals.find(g => g.id === id) || null;
  }

  async createGoal(data: any): Promise<FinancialGoal> {
    const goals = await this.getGoals();
    const newGoal: FinancialGoal = {
      ...data,
      id: this.generateId(),
      currentAmount: 0,
      percentage: 0,
      status: 'in_progress',
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    goals.push(newGoal);
    await this.saveEntities(this.KEYS.GOALS, goals);
    return newGoal;
  }

  async updateGoal(id: string, data: any): Promise<FinancialGoal> {
    const goals = await this.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Goal not found');
    goals[index] = { ...goals[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.GOALS, goals);
    return goals[index];
  }

  async deleteGoal(id: string): Promise<void> {
    const goals = await this.getGoals();
    const filtered = goals.filter(g => g.id !== id);
    await this.saveEntities(this.KEYS.GOALS, filtered);
  }

  async updateGoalProgress(id: string, amount: number): Promise<FinancialGoal> {
    const goals = await this.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Goal not found');
    goals[index].currentAmount += amount;
    goals[index].updatedAt = this.now();
    await this.saveEntities(this.KEYS.GOALS, goals);
    return goals[index];
  }

  async getBudgetAnalytics(): Promise<BudgetAnalytics> {
    return {
      totalBudgeted: 10000,
      totalSpent: 5000,
      totalRemaining: 5000,
      savingsRate: 0.5,
      budgetVariance: 0,
      categories: [],
      periodOverviews: [],
    };
  }

  async getBudgetAlerts(): Promise<BudgetAlert[]> {
    return [];
  }

  async markAlertAsRead(id: string): Promise<void> {
    // Mock
  }

  async getBudgetCategories(): Promise<any[]> {
    return [];
  }

  // Categorization Methods
  async getCategories(): Promise<TransactionCategory[]> {
    return this.getEntities<TransactionCategory>(this.KEYS.CATEGORIES);
  }

  async getCategory(id: string): Promise<TransactionCategory | null> {
    const categories = await this.getCategories();
    return categories.find(c => c.id === id) || null;
  }

  async createCategory(data: any): Promise<TransactionCategory> {
    const categories = await this.getCategories();
    const newCategory: TransactionCategory = {
      ...data,
      id: this.generateId(),
      userId: 'current_user',
      isActive: true,
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    categories.push(newCategory);
    await this.saveEntities(this.KEYS.CATEGORIES, categories);
    return newCategory;
  }

  async updateCategory(id: string, data: any): Promise<TransactionCategory> {
    const categories = await this.getCategories();
    const index = categories.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Category not found');
    categories[index] = { ...categories[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.CATEGORIES, categories);
    return categories[index];
  }

  async deleteCategory(id: string): Promise<void> {
    const categories = await this.getCategories();
    const filtered = categories.filter(c => c.id !== id);
    await this.saveEntities(this.KEYS.CATEGORIES, filtered);
  }

  async getRules(): Promise<TransactionRule[]> {
    return this.getEntities<TransactionRule>(this.KEYS.RULES);
  }

  async getRule(id: string): Promise<TransactionRule | null> {
    const rules = await this.getRules();
    return rules.find(r => r.id === id) || null;
  }

  async createRule(data: any): Promise<TransactionRule> {
    const rules = await this.getRules();
    const newRule: TransactionRule = {
      ...data,
      id: this.generateId(),
      userId: 'current_user',
      isActive: true,
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    rules.push(newRule);
    await this.saveEntities(this.KEYS.RULES, rules);
    return newRule;
  }

  async updateRule(id: string, data: any): Promise<TransactionRule> {
    const rules = await this.getRules();
    const index = rules.findIndex(r => r.id === id);
    if (index === -1) throw new Error('Rule not found');
    rules[index] = { ...rules[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.RULES, rules);
    return rules[index];
  }

  async deleteRule(id: string): Promise<void> {
    const rules = await this.getRules();
    const filtered = rules.filter(r => r.id !== id);
    await this.saveEntities(this.KEYS.RULES, filtered);
  }

  async categorizeTransaction(data: any): Promise<CategorizationResult> {
    return {
      transactionId: data.transactionId,
      categoryId: 'mock_category_id',
      confidence: 0.9,
      isAutoCategorized: true,
    };
  }

  async batchCategorize(data: any): Promise<CategorizationResult[]> {
    return data.transactionIds.map((id: string) => ({
      transactionId: id,
      categoryId: 'mock_category_id',
      confidence: 0.9,
      isAutoCategorized: true,
    }));
  }

  async getCategoryAnalytics(params: any): Promise<any[]> {
    return [];
  }

  async getCategoryTrends(params: any): Promise<any[]> {
    return [];
  }

  async getCategorySuggestions(params: any): Promise<any[]> {
    return [];
  }

  async exportCategories(): Promise<any> {
    return { categories: [], rules: [] };
  }

  async importCategories(data: any): Promise<any> {
    return { categoriesImported: 0, rulesImported: 0, errors: [] };
  }

  // AI Analytics Methods
  async getCashFlowPredictions(params: any): Promise<CashFlowPrediction[]> {
    const transactions = await this.getTransactions();
    return AIInsightsService.getInstance().generateCashFlowPredictions(
      transactions,
      params.startDate,
      params.endDate
    );
  }

  async generateCashFlowPrediction(params: any): Promise<CashFlowPrediction> {
    // For now, just return the first prediction from the list
    const predictions = await this.getCashFlowPredictions({
      startDate: params.period,
      endDate: params.period
    });
    return predictions[0];
  }

  async getExpenseAnomalies(params: any): Promise<ExpenseAnomaly[]> {
    const transactions = await this.getTransactions();
    return AIInsightsService.getInstance().generateExpenseAnomalies(transactions);
  }

  async detectAnomalies(params: any): Promise<ExpenseAnomaly[]> {
    return this.getExpenseAnomalies(params);
  }

  async reviewAnomaly(params: any): Promise<ExpenseAnomaly> {
    // Mock implementation
    return {
      id: params.anomalyId,
      isReviewed: true,
      ...params
    } as ExpenseAnomaly;
  }

  async getRevenueForecasts(params: any): Promise<RevenueForecast[]> {
    const transactions = await this.getTransactions();
    return AIInsightsService.getInstance().generateRevenueForecasts(
      transactions,
      params.startDate,
      params.endDate
    );
  }

  async generateRevenueForecast(params: any): Promise<RevenueForecast> {
    const forecasts = await this.getRevenueForecasts({
      startDate: new Date().toISOString(),
      endDate: new Date().toISOString()
    });
    return forecasts[0];
  }

  async getRecommendations(params: any): Promise<SmartRecommendation[]> {
    const transactions = await this.getTransactions();
    return AIInsightsService.getInstance().generateRecommendations(transactions);
  }

  async generateRecommendations(params: any): Promise<SmartRecommendation[]> {
    return this.getRecommendations(params);
  }

  async implementRecommendation(params: any): Promise<SmartRecommendation> {
    return {
      id: params.recommendationId,
      isImplemented: true,
      implementationDate: new Date().toISOString(),
      ...params
    } as SmartRecommendation;
  }

  async getFinancialHealthScore(params: any): Promise<FinancialHealthScore> {
    const transactions = await this.getTransactions();
    const pixTransactions = await this.getPixTransactions();
    const nfes = await this.getNFEs();

    return AIInsightsService.getInstance().generateFinancialHealth(
      transactions,
      pixTransactions,
      nfes
    );
  }

  async calculateFinancialHealth(params: any): Promise<FinancialHealthScore> {
    return this.getFinancialHealthScore(params);
  }

  async getSpendingPatterns(params: any): Promise<SpendingPattern[]> {
    const transactions = await this.getTransactions();
    return AIInsightsService.getInstance().generateSpendingPatterns(transactions);
  }

  async analyzeSpendingPatterns(params: any): Promise<SpendingPattern[]> {
    return this.getSpendingPatterns(params);
  }

  async markInsightAsRead(id: string): Promise<AIInsight> {
    const insights = await this.getAIInsights();
    const insight = insights.find(i => i.id === id);
    if (!insight) throw new Error('Insight not found');
    return this.updateAIInsight(id, { isRead: true });
  }

  async deleteInsight(id: string): Promise<void> {
    const insights = await this.getEntities<StoredAIInsight>(this.KEYS.AI_INSIGHTS);
    const filtered = insights.filter(i => i.id !== id);
    await this.saveEntities(this.KEYS.AI_INSIGHTS, filtered);
  }

  async markInsightAsActioned(params: any): Promise<AIInsight> {
    return this.updateAIInsight(params.insightId, { isActioned: true });
  }

  async retrainModels(params: any): Promise<any> {
    return { models: [], trainingDataPeriod: { startDate: '', endDate: '' }, results: [] };
  }

  async getModelPerformance(): Promise<any[]> {
    return [];
  }

  async getPredictiveAccuracy(params: any): Promise<any> {
    return { model: '', period: '', actualVsPredicted: [], overallAccuracy: 0, mape: 0 };
  }

  async getFeatureImportance(params: any): Promise<any[]> {
    return [];
  }

  // Advanced Invoice Methods
  async getRecurringTemplates(filters?: any): Promise<RecurringInvoiceTemplate[]> {
    let templates = await this.getEntities<RecurringInvoiceTemplate>(this.KEYS.RECURRING_TEMPLATES);
    if (filters) {
      if (filters.isActive !== undefined) {
        templates = templates.filter(t => t.isActive === filters.isActive);
      }
      if (filters.frequency) {
        templates = templates.filter(t => t.frequency === filters.frequency);
      }
    }
    return templates;
  }

  async getRecurringTemplate(id: string): Promise<RecurringInvoiceTemplate | null> {
    const templates = await this.getRecurringTemplates();
    return templates.find(t => t.id === id) || null;
  }

  async createRecurringTemplate(data: any): Promise<RecurringInvoiceTemplate> {
    const templates = await this.getRecurringTemplates();
    const newTemplate: RecurringInvoiceTemplate = {
      ...data,
      id: this.generateId(),
      userId: 'current_user',
      isActive: true,
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    templates.push(newTemplate);
    await this.saveEntities(this.KEYS.RECURRING_TEMPLATES, templates);
    return newTemplate;
  }

  async updateRecurringTemplate(id: string, data: any): Promise<RecurringInvoiceTemplate> {
    const templates = await this.getRecurringTemplates();
    const index = templates.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Template not found');
    templates[index] = { ...templates[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.RECURRING_TEMPLATES, templates);
    return templates[index];
  }

  async deleteRecurringTemplate(id: string): Promise<void> {
    const templates = await this.getRecurringTemplates();
    const filtered = templates.filter(t => t.id !== id);
    await this.saveEntities(this.KEYS.RECURRING_TEMPLATES, filtered);
  }

  async getAdvancedInvoices(filters?: any): Promise<AdvancedInvoice[]> {
    let invoices = await this.getEntities<AdvancedInvoice>(this.KEYS.ADVANCED_INVOICES);
    if (filters) {
      if (filters.status) {
        invoices = invoices.filter(i => i.status === filters.status);
      }
      if (filters.customerId) {
        invoices = invoices.filter(i => i.customerId === filters.customerId);
      }
      // Add date range filtering if needed
    }
    return invoices;
  }

  async getAdvancedInvoice(id: string): Promise<AdvancedInvoice | null> {
    const invoices = await this.getAdvancedInvoices();
    return invoices.find(i => i.id === id) || null;
  }

  async createAdvancedInvoice(data: any): Promise<AdvancedInvoice> {
    const invoices = await this.getAdvancedInvoices();
    const newInvoice: AdvancedInvoice = {
      ...data,
      id: this.generateId(),
      number: `INV-${Date.now()}`,
      series: '1',
      status: 'draft',
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    invoices.push(newInvoice);
    await this.saveEntities(this.KEYS.ADVANCED_INVOICES, invoices);
    return newInvoice;
  }

  async updateAdvancedInvoice(id: string, data: any): Promise<AdvancedInvoice> {
    const invoices = await this.getAdvancedInvoices();
    const index = invoices.findIndex(i => i.id === id);
    if (index === -1) throw new Error('Invoice not found');
    invoices[index] = { ...invoices[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.ADVANCED_INVOICES, invoices);
    return invoices[index];
  }

  async deleteAdvancedInvoice(id: string): Promise<void> {
    const invoices = await this.getAdvancedInvoices();
    const filtered = invoices.filter(i => i.id !== id);
    await this.saveEntities(this.KEYS.ADVANCED_INVOICES, filtered);
  }

  async consultNFE(id: string): Promise<any> {
    return { status: 'authorized', key: 'mock_key', events: [] };
  }

  async sendInvoiceEmail(data: any): Promise<any> {
    return { id: this.generateId(), status: 'sent', createdAt: this.now() };
  }

  async getEmailDeliveries(params: any): Promise<any[]> {
    return [];
  }

  async sendInvoiceWhatsApp(data: any): Promise<any> {
    return { id: this.generateId(), status: 'sent', createdAt: this.now() };
  }

  async getWhatsAppDeliveries(params: any): Promise<any[]> {
    return [];
  }

  async getInvoiceAnalytics(params: any): Promise<InvoiceAnalytics> {
    return {
      period: '2025',
      totalInvoices: 10,
      totalAmount: 10000,
      paidAmount: 8000,
      pendingAmount: 2000,
      overdueAmount: 0,
      averageAmount: 1000,
      paymentMethods: [],
      customerBreakdown: [],
      trends: { monthlyGrowth: 0, yearlyGrowth: 0, averagePaymentTime: 5, latePaymentRate: 0 },
    };
  }

  async getCustomerInvoiceHistory(params: any): Promise<any> {
    return { customerId: params.customerId, invoices: [], summary: {} };
  }

  async batchGenerateInvoices(params: any): Promise<any> {
    return { generated: 0, failed: 0, errors: [] };
  }

  async batchSendInvoices(params: any): Promise<any> {
    return { sent: 0, failed: 0, errors: [] };
  }

  async batchCancelNFEs(params: any): Promise<any> {
    return { cancelled: 0, failed: 0, errors: [] };
  }

  async searchInvoices(params: any): Promise<any> {
    return { invoices: [], total: 0, page: 1, totalPages: 1 };
  }

  async getInvoiceTemplates(params?: any): Promise<any[]> {
    return [];
  }

  async createInvoiceTemplate(data: any): Promise<any> {
    return { ...data, id: this.generateId() };
  }

  // Bank Integration Methods
  async getBankAccounts(): Promise<BankAccount[]> {
    return this.getEntities<BankAccount>(this.KEYS.BANK_ACCOUNTS);
  }

  async getBankAccount(id: string): Promise<BankAccount | null> {
    const accounts = await this.getBankAccounts();
    return accounts.find(a => a.id === id) || null;
  }

  async connectBankAccount(data: any): Promise<BankAccount> {
    const accounts = await this.getBankAccounts();
    const newAccount: BankAccount = {
      ...data,
      id: this.generateId(),
      institution: { name: 'Mock Bank', code: data.institutionCode, type: 'checking' },
      account: { type: 'checking', number: '12345', name: 'Mock Account', balance: 1000, currency: 'BRL' },
      connection: { id: this.generateId(), provider: 'manual', status: 'connected', syncFrequency: 'daily', autoSync: true },
      features: { transactions: true, balance: true, transfers: true, payments: true, investments: false },
      isActive: true,
      isPrimary: false,
      userId: 'current_user',
      createdAt: this.now(),
      updatedAt: this.now(),
    };
    accounts.push(newAccount);
    await this.saveEntities(this.KEYS.BANK_ACCOUNTS, accounts);
    return newAccount;
  }

  async disconnectBankAccount(params: any): Promise<void> {
    // Mock
  }

  async updateBankAccount(id: string, data: any): Promise<BankAccount> {
    const accounts = await this.getBankAccounts();
    const index = accounts.findIndex(a => a.id === id);
    if (index === -1) throw new Error('Account not found');
    accounts[index] = { ...accounts[index], ...data, updatedAt: this.now() };
    await this.saveEntities(this.KEYS.BANK_ACCOUNTS, accounts);
    return accounts[index];
  }

  async deleteBankAccount(id: string): Promise<void> {
    const accounts = await this.getBankAccounts();
    const filtered = accounts.filter(a => a.id !== id);
    await this.saveEntities(this.KEYS.BANK_ACCOUNTS, filtered);
  }

  async getBankTransactions(params: any): Promise<BankTransaction[]> {
    return this.getEntities<BankTransaction>(this.KEYS.BANK_TRANSACTIONS);
  }

  async syncBankTransactions(params: any): Promise<BankSync> {
    return {
      id: this.generateId(),
      accountId: params.accountId,
      status: 'completed',
      type: 'manual',
      startDate: this.now(),
      transactionsFound: 0,
      transactionsImported: 0,
      transactionsUpdated: 0,
      errors: [],
      startedAt: this.now(),
    };
  }

  async getSyncHistory(params: any): Promise<BankSync[]> {
    return [];
  }

  async cancelSync(id: string): Promise<void> {
    // Mock
  }

  async reconcileTransaction(params: any): Promise<BankTransaction> {
    throw new Error('Not implemented');
  }

  async unreconcileTransaction(id: string): Promise<BankTransaction> {
    throw new Error('Not implemented');
  }

  async categorizeBankTransaction(params: any): Promise<BankTransaction> {
    throw new Error('Not implemented');
  }

  async createTransfer(data: any): Promise<TransferRequest> {
    return {
      ...data,
      id: this.generateId(),
      status: 'completed',
      metadata: { source: 'internal' },
      createdAt: this.now(),
      updatedAt: this.now(),
    };
  }

  async getTransfers(params: any): Promise<TransferRequest[]> {
    return [];
  }

  async cancelTransfer(params: any): Promise<void> {
    // Mock
  }

  async getBankAnalytics(params: any): Promise<BankAnalytics> {
    return {
      accountId: params.accountId,
      period: '2025',
      totalInflow: 5000,
      totalOutflow: 3000,
      netFlow: 2000,
      transactionCount: 10,
      averageTransaction: 500,
      largestTransaction: 1000,
      smallestTransaction: 100,
      categoryBreakdown: [],
      monthlyTrend: [],
      predictions: { nextMonthBalance: 3000, cashFlowProjection: [] },
    };
  }

  async getCrossAccountAnalytics(params: any): Promise<any> {
    return { totalBalance: 10000, totalInflow: 5000, totalOutflow: 3000, accounts: [], trends: {} };
  }

  async getSupportedInstitutions(params: any): Promise<any[]> {
    return [
      { code: '001', name: 'Banco do Brasil', country: 'BR', features: [], connectionTypes: [] },
      { code: '341', name: 'Itaú', country: 'BR', features: [], connectionTypes: [] },
    ];
  }

  async testConnection(params: any): Promise<any> {
    return { success: true, message: 'Connection successful' };
  }

  async batchCategorizeTransactions(params: any): Promise<any> {
    return { categorized: 0, failed: 0, errors: [] };
  }

  async batchReconcileTransactions(params: any): Promise<any> {
    return { reconciled: 0, failed: 0, errors: [] };
  }

  async importTransactions(params: any): Promise<any> {
    return { imported: 0, failed: 0, errors: [] };
  }

  async exportTransactions(params: any): Promise<any> {
    return { url: 'https://example.com/transactions.csv', expiresAt: this.now() };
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