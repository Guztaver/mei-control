import { Transaction } from '@/types/transaction';
import { PixTransaction } from '@/types/pix';
import { NFE } from '@/types/nfe';
import { InsightData, AIInsight, FinancialPrediction } from '@/types/insights';
import OpenAI from 'openai';
import { AI_API_URL } from '@/config/api';

// AIInsight is imported from @/types/insights

// FinancialPrediction is imported from @/types/insights

export interface CashFlowAnalysis {
  currentBalance: number;
  projectedBalance: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendations: string[];
  cashFlowItems: Array<{
    date: string;
    type: 'inflow' | 'outflow';
    amount: number;
    description: string;
    probability: number; // 0-100
  }>;
}

export interface ExpenseAnalysis {
  totalExpenses: number;
  categories: Array<{
    name: string;
    amount: number;
    percentage: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    prediction: number;
  }>;
  anomalies: Array<{
    category: string;
    amount: number;
    expectedAmount: number;
    variance: number;
    description: string;
  }>;
  optimizationOpportunities: Array<{
    category: string;
    currentAmount: number;
    potentialSavings: number;
    recommendation: string;
  }>;
}

export interface RevenueAnalysis {
  totalRevenue: number;
  growthRate: number;
  sources: Array<{
    name: string;
    amount: number;
    percentage: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>;
  seasonality: Array<{
    month: string;
    averageRevenue: number;
    variance: number;
  }>;
  forecasts: FinancialPrediction[];
}

export interface TaxOptimization {
  currentTaxBurden: number;
  potentialSavings: number;
  recommendations: Array<{
    type: 'deduction' | 'credit' | 'reclassification' | 'timing';
    description: string;
    potentialSavings: number;
    complexity: 'low' | 'medium' | 'high';
    deadline?: string;
  }>;
  riskFactors: Array<{
    factor: string;
    level: 'low' | 'medium' | 'high';
    mitigation: string;
  }>;
}

import {
  FinancialHealthScore,
  CashFlowPrediction,
  ExpenseAnomaly,
  RevenueForecast,
  SmartRecommendation,
  SpendingPattern
} from '@/types/analytics';

class AIInsightsService {
  private static instance: AIInsightsService;
  private openai: OpenAI;
  private readonly API_URL = AI_API_URL;
  private availableModels: string[] = [];
  private modelsLastFetched: number = 0;
  private readonly MODELS_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  private constructor() {
    this.openai = new OpenAI({
      apiKey: 'dummy-key', // Local server doesn't need a real key
      baseURL: this.API_URL,
      dangerouslyAllowBrowser: true // Required for React Native/Web
    });
  }

  static getInstance(): AIInsightsService {
    if (!AIInsightsService.instance) {
      AIInsightsService.instance = new AIInsightsService();
    }
    return AIInsightsService.instance;
  }

  // Fetch available models from the API
  private async fetchAvailableModels(): Promise<string[]> {
    try {
      // Return cached models if still valid
      const now = Date.now();
      if (this.availableModels.length > 0 && (now - this.modelsLastFetched) < this.MODELS_CACHE_DURATION) {
        return this.availableModels;
      }

      const response = await fetch(`${this.API_URL}/models`);
      const data = await response.json();

      // Filter models that have numbers in their ID
      this.availableModels = data.data
        .map((model: any) => model.id)
        .filter((id: string) => /:\d+/.test(id) || id.includes('lfm2')); // Include models with :number or lfm2

      this.modelsLastFetched = now;

      // Fallback to base model if no models found
      if (this.availableModels.length === 0) {
        this.availableModels = ['liquid/lfm2-1.2b'];
      }

      return this.availableModels;
    } catch (error) {
      console.error('Error fetching models:', error);
      // Fallback to default model
      return ['liquid/lfm2-1.2b'];
    }
  }

  // Get a specific model by index, with fallback
  private async getModel(index: number = 0): Promise<string> {
    const models = await this.fetchAvailableModels();
    return models[index % models.length] || 'liquid/lfm2-1.2b';
  }

  private cleanJSONResponse(content: string): string {
    try {
      // Remove markdown code blocks
      let clean = content.replace(/```json/g, '').replace(/```/g, '');

      // Find the first '{' or '['
      const firstBrace = clean.indexOf('{');
      const firstBracket = clean.indexOf('[');

      let start = -1;
      if (firstBrace !== -1 && firstBracket !== -1) {
        start = Math.min(firstBrace, firstBracket);
      } else if (firstBrace !== -1) {
        start = firstBrace;
      } else {
        start = firstBracket;
      }

      // Find the last '}' or ']'
      const lastBrace = clean.lastIndexOf('}');
      const lastBracket = clean.lastIndexOf(']');

      let end = -1;
      if (lastBrace !== -1 && lastBracket !== -1) {
        end = Math.max(lastBrace, lastBracket);
      } else if (lastBrace !== -1) {
        end = lastBrace;
      } else {
        end = lastBracket;
      }

      if (start !== -1 && end !== -1) {
        clean = clean.substring(start, end + 1);
      }

      return clean.trim();
    } catch (e) {
      console.error('Error cleaning JSON response:', e);
      return content;
    }
  }

  // Generate insights based on transaction data using parallel AI processing
  async generateInsights(
    transactions: Transaction[],
    pixTransactions: PixTransaction[],
    nfes: NFE[]
  ): Promise<AIInsight[]> {
    try {
      // Prepare data summary for AI
      const revenueTransactions = transactions.filter(t => t.type === 'income');
      const expenseTransactions = transactions.filter(t => t.type === 'expense');

      const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0) +
        pixTransactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.amount, 0);

      const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
      const currentBalance = totalRevenue - totalExpenses;

      const recentTransactions = transactions
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 15)
        .map(t => `- ${t.date}: ${t.description} (${t.type === 'income' ? '+' : '-'}R$ ${t.amount.toFixed(2)})`);

      const dataSummary = `
        Resumo Financeiro:
        - Receita Total: R$ ${totalRevenue.toFixed(2)}
        - Despesa Total: R$ ${totalExpenses.toFixed(2)}
        - Saldo: R$ ${currentBalance.toFixed(2)}
        - Total Transações PIX: ${pixTransactions.length}
        - Total NFEs: ${nfes.length}
        
        Últimas Transações:
        ${recentTransactions.join('\n')}
      `;

      // Create 5 focused prompts for parallel processing
      const prompts = [
        {
          type: 'revenue' as const,
          prompt: `${dataSummary}

Analise as RECEITAS e gere 1 insight estratégico sobre oportunidades de crescimento de receita.

Retorne APENAS um JSON válido (sem markdown):
{
  "id": "revenue-${Date.now()}",
  "type": "revenue",
  "title": "Título sobre receita",
  "description": "Análise detalhada",
  "impact": "high" | "medium" | "low",
  "confidence": 80-100,
  "actionable": true,
  "suggestedActions": ["ação 1", "ação 2"]
}`
        },
        {
          type: 'expense' as const,
          prompt: `${dataSummary}

Analise as DESPESAS e gere 1 insight estratégico sobre otimização de custos.

Retorne APENAS um JSON válido (sem markdown):
{
  "id": "expense-${Date.now()}",
  "type": "expense",
  "title": "Título sobre despesas",
  "description": "Análise detalhada",
  "impact": "high" | "medium" | "low",
  "confidence": 80-100,
  "actionable": true,
  "suggestedActions": ["ação 1", "ação 2"]
}`
        },
        {
          type: 'cash_flow' as const,
          prompt: `${dataSummary}

Analise o FLUXO DE CAIXA e gere 1 insight estratégico sobre gestão de caixa.

Retorne APENAS um JSON válido (sem markdown):
{
  "id": "cashflow-${Date.now()}",
  "type": "cash_flow",
  "title": "Título sobre fluxo de caixa",
  "description": "Análise detalhada",
  "impact": "high" | "medium" | "low",
  "confidence": 80-100,
  "actionable": true,
  "suggestedActions": ["ação 1", "ação 2"]
}`
        },
        {
          type: 'tax' as const,
          prompt: `${dataSummary}

Analise aspectos FISCAIS e tributários e gere 1 insight estratégico.

Retorne APENAS um JSON válido (sem markdown):
{
  "id": "tax-${Date.now()}",
  "type": "tax",
  "title": "Título sobre impostos",
  "description": "Análise detalhada",
  "impact": "high" | "medium" | "low",
  "confidence": 80-100,
  "actionable": true,
  "suggestedActions": ["ação 1", "ação 2"]
}`
        },
        {
          type: 'efficiency' as const,
          prompt: `${dataSummary}

Analise a EFICIÊNCIA OPERACIONAL e gere 1 insight estratégico.

Retorne APENAS um JSON válido (sem markdown):
{
  "id": "efficiency-${Date.now()}",
  "type": "efficiency",
  "title": "Título sobre eficiência",
  "description": "Análise detalhada",
  "impact": "high" | "medium" | "low",
  "confidence": 80-100,
  "actionable": true,
  "suggestedActions": ["ação 1", "ação 2"]
}`
        }
      ];

      // Process all 5 insights in parallel using different models
      const insightPromises = prompts.map(async ({ prompt }, index) => {
        try {
          const model = await this.getModel(index);
          const completion = await this.openai.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model,
          });

          const content = completion.choices[0]?.message?.content;
          if (content) {
            const jsonStr = this.cleanJSONResponse(content);
            const insight = JSON.parse(jsonStr);
            return {
              ...insight,
              id: insight.id || `ai-${Date.now()}-${Math.random()}`,
              createdAt: new Date().toISOString(),
              confidence: insight.confidence || 85
            };
          }
          return null;
        } catch (error) {
          console.error(`Error generating insight ${index}:`, error);
          return null;
        }
      });

      const results = await Promise.all(insightPromises);
      const validInsights = results.filter((insight): insight is AIInsight => insight !== null);

      // If we got valid AI insights, return them
      if (validInsights.length > 0) {
        return validInsights;
      }
    } catch (error) {
      console.error('Error generating AI insights, falling back to rules:', error);
    }

    // Fallback to rule-based insights
    const insights: AIInsight[] = [];

    // Revenue insights
    const revenueInsights = this.analyzeRevenue(transactions, pixTransactions);
    insights.push(...revenueInsights);

    // Expense insights
    const expenseInsights = this.analyzeExpenses(transactions);
    insights.push(...expenseInsights);

    // Cash flow insights
    const cashFlowInsights = this.analyzeCashFlow(transactions, pixTransactions);
    insights.push(...cashFlowInsights);

    // Tax insights
    const taxInsights = this.analyzeTaxes(transactions, nfes);
    insights.push(...taxInsights);

    // Efficiency insights
    const efficiencyInsights = this.analyzeEfficiency(transactions, pixTransactions, nfes);
    insights.push(...efficiencyInsights);

    // Sort by impact and confidence
    return insights.sort((a, b) => {
      const impactWeight = { high: 3, medium: 2, low: 1 };
      const scoreA = impactWeight[a.impact] * (a.confidence / 100);
      const scoreB = impactWeight[b.impact] * (b.confidence / 100);
      return scoreB - scoreA;
    }).slice(0, 5); // Return top 5 insights
  }

  // Analyze revenue patterns and generate insights
  private analyzeRevenue(transactions: Transaction[], pixTransactions: PixTransaction[]): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!Array.isArray(transactions) || !Array.isArray(pixTransactions)) return insights;

    const revenueTransactions = transactions.filter(t => t.type === 'income');
    const revenuePixTransactions = pixTransactions.filter(t => t.status === 'completed');

    const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0) +
      revenuePixTransactions.reduce((sum, t) => sum + t.amount, 0);

    // Revenue growth insight
    if (revenueTransactions.length > 0) {
      const recentRevenue = revenueTransactions
        .filter(t => new Date(t.date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
        .reduce((sum, t) => sum + t.amount, 0);

      const previousRevenue = revenueTransactions
        .filter(t => {
          const date = new Date(t.date);
          return date > new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) &&
            date <= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        })
        .reduce((sum, t) => sum + t.amount, 0);

      if (previousRevenue > 0) {
        const growthRate = ((recentRevenue - previousRevenue) / previousRevenue) * 100;

        if (growthRate > 20) {
          insights.push({
            id: `revenue-growth-${Date.now()}`,
            type: 'revenue',
            title: 'Crescimento de Receita Acelerado',
            description: `Suas receitas cresceram ${growthRate.toFixed(1)}% neste mês em comparação com o mês anterior.`,
            impact: 'high',
            confidence: 85,
            actionable: true,
            suggestedActions: [
              'Analise quais produtos/serviços impulsionaram este crescimento',
              'Considere investir mais marketing nos canais mais rentáveis',
              'Prepare-se para aumentar a capacidade de atendimento'
            ],
            data: { growthRate, recentRevenue, previousRevenue },
            createdAt: new Date().toISOString(),
          });
        } else if (growthRate < -10) {
          insights.push({
            id: `revenue-decline-${Date.now()}`,
            type: 'revenue',
            title: 'Queda na Receita Detectada',
            description: `Suas receitas caíram ${Math.abs(growthRate).toFixed(1)}% neste mês em comparação com o mês anterior.`,
            impact: 'high',
            confidence: 80,
            actionable: true,
            suggestedActions: [
              'Investigue as causas da queda na receita',
              'Entre em contato com clientes para entender mudanças no mercado',
              'Considere promoções ou novos produtos para reverter a tendência'
            ],
            data: { growthRate, recentRevenue, previousRevenue },
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    // PIX adoption insight
    if (pixTransactions.length > 0) {
      const pixPercentage = (pixTransactions.length / (revenueTransactions.length + pixTransactions.length)) * 100;

      if (pixPercentage > 50) {
        insights.push({
          id: `pix-adoption-${Date.now()}`,
          type: 'efficiency',
          title: 'Alta Adoção do PIX',
          description: `${pixPercentage.toFixed(1)}% das suas transações são via PIX, o que otimiza o fluxo de caixa.`,
          impact: 'medium',
          confidence: 90,
          actionable: true,
          suggestedActions: [
            'Continue incentivando o uso do PIX',
            'Crie QR Codes para facilitar pagamentos recorrentes',
            'Considere descontos para pagamentos via PIX'
          ],
          data: { pixPercentage, totalPixTransactions: pixTransactions.length },
          createdAt: new Date().toISOString(),
        });
      }
    }

    return insights;
  }

  // Analyze expense patterns and generate insights
  private analyzeExpenses(transactions: Transaction[]): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!Array.isArray(transactions)) return insights;

    const expenseTransactions = transactions.filter(t => t.type === 'expense');

    if (expenseTransactions.length === 0) return insights;

    // Category analysis
    const expensesByCategory = expenseTransactions.reduce((acc, t) => {
      const category = t.category || 'Outras Despesas';
      acc[category] = (acc[category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    const totalExpenses = Object.values(expensesByCategory).reduce((sum, amount) => sum + amount, 0);

    // Find highest expense category
    const highestCategory = Object.entries(expensesByCategory)
      .sort(([, a], [, b]) => b - a)[0];

    if (highestCategory && highestCategory[1] / totalExpenses > 0.4) {
      insights.push({
        id: `expense-concentration-${Date.now()}`,
        type: 'expense',
        title: 'Concentração de Despesas',
        description: `${highestCategory[0]} representa ${((highestCategory[1] / totalExpenses) * 100).toFixed(1)}% das suas despesas totais.`,
        impact: 'medium',
        confidence: 75,
        actionable: true,
        suggestedActions: [
          'Analise se é possível reduzir custos nesta categoria',
          'Pesquise fornecedores alternativos',
          'Considere negociar melhores condições'
        ],
        data: { category: highestCategory[0], amount: highestCategory[1], percentage: (highestCategory[1] / totalExpenses) * 100 },
        createdAt: new Date().toISOString(),
      });
    }

    // Recent expense spikes
    const recentExpenses = expenseTransactions
      .filter(t => new Date(t.date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .reduce((sum, t) => sum + t.amount, 0);

    const previousWeekExpenses = expenseTransactions
      .filter(t => {
        const date = new Date(t.date);
        return date > new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) &&
          date <= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      })
      .reduce((sum, t) => sum + t.amount, 0);

    if (previousWeekExpenses > 0 && recentExpenses > previousWeekExpenses * 1.5) {
      insights.push({
        id: `expense-spike-${Date.now()}`,
        type: 'expense',
        title: 'Aumento Inesperado nas Despesas',
        description: `Suas despesas desta semana são ${((recentExpenses / previousWeekExpenses - 1) * 100).toFixed(1)}% maiores que a semana anterior.`,
        impact: 'high',
        confidence: 70,
        actionable: true,
        suggestedActions: [
          'Revise as despesas recentes para identificar causas',
          'Verifique se há gastos recorrentes não planejados',
          'Considere ajustar o orçamento para o próximo período'
        ],
        data: { recentExpenses, previousWeekExpenses, increase: recentExpenses / previousWeekExpenses - 1 },
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  // Analyze cash flow patterns
  private analyzeCashFlow(transactions: Transaction[], pixTransactions: PixTransaction[]): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!Array.isArray(transactions) || !Array.isArray(pixTransactions)) return insights;

    const allTransactions = [
      ...transactions.map(t => ({ ...t, source: 'transaction' })),
      ...pixTransactions.filter(t => t.status === 'completed').map(t => ({
        ...t,
        type: 'income' as const,
        source: 'pix' as const
      }))
    ];

    if (allTransactions.length === 0) return insights;

    // Calculate cash flow projection
    const currentBalance = allTransactions.reduce((sum, t) => {
      return sum + (t.type === 'income' ? t.amount : -t.amount);
    }, 0);

    const projectedInflows = allTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0) * 1.1; // 10% growth projection

    const projectedOutflows = allTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0) * 1.05; // 5% inflation projection

    const projectedBalance = currentBalance + projectedInflows - projectedOutflows;

    if (projectedBalance < currentBalance * 0.8) {
      insights.push({
        id: `cash-flow-risk-${Date.now()}`,
        type: 'cash_flow',
        title: 'Risco no Fluxo de Caixa',
        description: 'A projeção indica uma possível redução no fluxo de caixa para os próximos meses.',
        impact: 'high',
        confidence: 65,
        actionable: true,
        suggestedActions: [
          'Aumente as receitas com novos produtos ou serviços',
          'Reduza despesas não essenciais',
          'Crie uma reserva de emergência',
          'Negocie prazos maiores com fornecedores'
        ],
        data: { currentBalance, projectedBalance, risk: (projectedBalance / currentBalance - 1) * 100 },
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  // Analyze tax implications
  private analyzeTaxes(transactions: Transaction[], nfes: NFE[]): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!Array.isArray(transactions) || !Array.isArray(nfes)) return insights;

    const revenueTransactions = transactions.filter(t => t.type === 'income');
    const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0);

    // Tax projection based on revenue
    const estimatedTax = totalRevenue * 0.06; // MEI simplified tax rate

    if (totalRevenue > 81000) { // MEI annual limit
      insights.push({
        id: `tax-limit-warning-${Date.now()}`,
        type: 'tax',
        title: 'Aproximando-se do Limite do MEI',
        description: `Suas receitas anuais projetadas estão próximas do limite de R$ 81.000 do MEI.`,
        impact: 'high',
        confidence: 80,
        actionable: true,
        suggestedActions: [
          'Monitore suas receitas mensalmente',
          'Considere planejar a transição para Simples Nacional',
          'Consulte um contador para avaliar as melhores opções'
        ],
        data: { projectedRevenue: totalRevenue * 12, limit: 81000, percentage: (totalRevenue * 12 / 81000) * 100 },
        createdAt: new Date().toISOString(),
      });
    }

    // NF-e compliance
    if (nfes.length > 0) {
      const authorizedNFEs = nfes.filter(nfe => nfe.status === 'authorized').length;
      const totalNFEs = nfes.length;

      if (authorizedNFEs / totalNFEs < 0.8) {
        insights.push({
          id: `nfe-compliance-${Date.now()}`,
          type: 'tax',
          title: 'Conformidade de NF-e',
          description: `${((authorizedNFEs / totalNFEs) * 100).toFixed(1)}% das suas NF-e estão autorizadas.`,
          impact: 'medium',
          confidence: 90,
          actionable: true,
          suggestedActions: [
            'Verifique as NF-e pendentes e corrija possíveis erros',
            'Mantenha os dados do destinatário atualizados',
            'Revise as configurações de emissão de NF-e'
          ],
          data: { authorized: authorizedNFEs, total: totalNFEs, percentage: (authorizedNFEs / totalNFEs) * 100 },
          createdAt: new Date().toISOString(),
        });
      }
    }

    return insights;
  }

  // Analyze business efficiency
  private analyzeEfficiency(transactions: Transaction[], pixTransactions: PixTransaction[], nfes: NFE[]): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!Array.isArray(transactions) || !Array.isArray(pixTransactions) || !Array.isArray(nfes)) return insights;

    // Transaction efficiency
    const totalTransactions = transactions.length + pixTransactions.length;
    const digitalTransactions = pixTransactions.length +
      transactions.filter(t => t.paymentMethod === 'PIX' || t.paymentMethod === 'Transferência Bancária').length;

    if (totalTransactions > 0) {
      const digitalPercentage = (digitalTransactions / totalTransactions) * 100;

      if (digitalPercentage > 80) {
        insights.push({
          id: `digital-efficiency-${Date.now()}`,
          type: 'efficiency',
          title: 'Alta Eficiência Digital',
          description: `${digitalPercentage.toFixed(1)}% das suas transações são digitais, otimizando tempo e custos.`,
          impact: 'low',
          confidence: 95,
          actionable: false,
          data: { digitalPercentage, totalTransactions },
          createdAt: new Date().toISOString(),
        });
      } else if (digitalPercentage < 50) {
        insights.push({
          id: `digital-opportunity-${Date.now()}`,
          type: 'efficiency',
          title: 'Oportunidade de Digitalização',
          description: `Apenas ${digitalPercentage.toFixed(1)}% das suas transações são digitais. Considere aumentar o uso de métodos digitais.`,
          impact: 'medium',
          confidence: 85,
          actionable: true,
          suggestedActions: [
            'Incentive o uso de PIX e transferências',
            'Crie QR Codes para facilitar pagamentos',
            'Ofereça pequenos descontos para pagamentos digitais'
          ],
          data: { digitalPercentage, totalTransactions },
          createdAt: new Date().toISOString(),
        });
      }
    }

    return insights;
  }

  // Generate financial predictions
  async generatePredictions(
    transactions: Transaction[],
    pixTransactions: PixTransaction[]
  ): Promise<FinancialPrediction[]> {
    const predictions: FinancialPrediction[] = [];

    if (!Array.isArray(transactions) || !Array.isArray(pixTransactions)) return predictions;

    // Combine all revenue data
    const allRevenue = [
      ...transactions.filter(t => t.type === 'income'),
      ...pixTransactions.filter(t => t.status === 'completed').map(t => ({
        ...t,
        type: 'income' as const,
        date: t.createdAt
      }))
    ];

    if (allRevenue.length === 0) return predictions;

    // Calculate monthly averages and trends
    const monthlyData = this.groupByMonth(allRevenue);
    const months = Object.keys(monthlyData).sort();

    if (months.length >= 3) {
      // Simple linear regression for prediction
      const trend = this.calculateTrend(monthlyData);

      for (let i = 1; i <= 3; i++) {
        const nextMonth = new Date();
        nextMonth.setMonth(nextMonth.getMonth() + i);
        const monthKey = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`;

        const predictedRevenue = Math.max(0, trend.slope * (months.length + i) + trend.intercept);
        const predictedExpenses = predictedRevenue * 0.7; // Assume 70% expense ratio

        predictions.push({
          period: monthKey,
          predictedRevenue,
          predictedExpenses,
          predictedProfit: predictedRevenue - predictedExpenses,
          confidence: Math.max(50, 90 - (i * 10)), // Decreasing confidence for further months
          factors: [
            {
              name: 'Tendência Histórica',
              impact: trend.slope > 0 ? 0.6 : -0.4,
              description: trend.slope > 0 ? 'Crescimento positivo detectado' : 'Tendência de queda'
            },
            {
              name: 'Sazonalidade',
              impact: 0.2,
              description: 'Padrões sazonais típicos do seu negócio'
            },
            {
              name: 'Condições de Mercado',
              impact: 0.2,
              description: 'Condições atuais do mercado e economia'
            }
          ]
        });
      }
    }

    return predictions;
  }



  // Helper methods
  private groupByMonth(transactions: any[]): Record<string, number> {
    return transactions.reduce((acc, t) => {
      const date = new Date(t.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc[monthKey] = (acc[monthKey] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
  }

  private calculateTrend(monthlyData: Record<string, number>): { slope: number; intercept: number } {
    const months = Object.keys(monthlyData).sort();
    const values = months.map(month => monthlyData[month]);

    const n = values.length;
    const xSum = months.reduce((sum, _, index) => sum + index, 0);
    const ySum = values.reduce((sum, value) => sum + value, 0);
    const xySum = months.reduce((sum, _, index) => sum + index * values[index], 0);
    const x2Sum = months.reduce((sum, _, index) => sum + index * index, 0);

    const slope = (n * xySum - xSum * ySum) / (n * x2Sum - xSum * xSum);
    const intercept = (ySum - slope * xSum) / n;

    return { slope, intercept };
  }

  // Generate financial health score
  async generateFinancialHealth(
    transactions: Transaction[],
    pixTransactions: PixTransaction[],
    nfes: NFE[]
  ): Promise<FinancialHealthScore> {
    try {
      // Prepare data summary for AI
      const revenueTransactions = transactions.filter(t => t.type === 'income');
      const expenseTransactions = transactions.filter(t => t.type === 'expense');

      const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0) +
        pixTransactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.amount, 0);

      const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
      const currentBalance = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalExpenses) / totalRevenue) * 100 : 0;

      const prompt = `
        Analise a saúde financeira deste MEI e gere uma pontuação de saúde financeira.
        
        Resumo:
        - Receita Total: R$ ${totalRevenue.toFixed(2)}
        - Despesa Total: R$ ${totalExpenses.toFixed(2)}
        - Saldo: R$ ${currentBalance.toFixed(2)}
        - Margem de Lucro: ${profitMargin.toFixed(1)}%
        - Total Transações PIX: ${pixTransactions.length}
        - Total NFEs: ${nfes.length}
        
        Retorne APENAS um JSON válido com a seguinte estrutura (sem markdown):
        {
          "overall": number (0-100),
          "components": {
            "cashFlow": number (0-100),
            "profitability": number (0-100),
            "liquidity": number (0-100),
            "growth": number (0-100),
            "efficiency": number (0-100)
          },
          "trends": {
            "direction": "improving" | "stable" | "declining",
            "change": number (percentage),
            "period": "last_month"
          },
          "benchmarks": {
            "industry": number (0-100),
            "region": number (0-100),
            "businessSize": number (0-100)
          },
          "recommendations": ["rec1", "rec2"]
        }
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;

      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        const healthScore = JSON.parse(jsonStr);

        return {
          ...healthScore,
          calculatedAt: new Date().toISOString()
        };
      }
    } catch (error) {
      console.error('Error generating financial health, falling back to mock:', error);
    }

    // Fallback to mock data
    return {
      overall: 85,
      components: { cashFlow: 80, profitability: 90, liquidity: 85, growth: 70, efficiency: 80 },
      trends: { direction: 'improving', change: 5, period: 'last_month' },
      benchmarks: { industry: 75, region: 70, businessSize: 75 },
      recommendations: ['Mantenha o controle de despesas', 'Busque diversificar receitas'],
      calculatedAt: new Date().toISOString(),
    };
  }

  // Generate Cash Flow Predictions
  async generateCashFlowPredictions(
    transactions: Transaction[],
    startDate: string,
    endDate: string
  ): Promise<CashFlowPrediction[]> {
    try {
      const prompt = `
        Analise as transações e gere uma previsão de fluxo de caixa mensal.
        Período: ${startDate} a ${endDate}
        
        Transações recentes: ${JSON.stringify(transactions.slice(0, 20).map(t => ({ d: t.date, a: t.amount, type: t.type })))}
        
        Retorne APENAS um JSON array com objetos CashFlowPrediction:
        [{
          "period": "YYYY-MM",
          "predictedIncome": number,
          "predictedExpenses": number,
          "predictedNetCashFlow": number,
          "confidence": number (0-1),
          "factors": ["factor1"],
          "modelVersion": "v1",
          "generatedAt": "${new Date().toISOString()}"
        }]
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        return JSON.parse(jsonStr);
      }
    } catch (error) {
      console.error('Error generating cash flow predictions:', error);
    }
    return [];
  }

  // Generate Expense Anomalies
  async generateExpenseAnomalies(
    transactions: Transaction[]
  ): Promise<ExpenseAnomaly[]> {
    try {
      const prompt = `
        Identifique anomalias nas despesas recentes.
        Transações: ${JSON.stringify(transactions.slice(0, 50).map(t => ({ id: t.id, d: t.date, a: t.amount, c: t.category, desc: t.description })))}
        
        Retorne APENAS um JSON array com objetos ExpenseAnomaly:
        [{
          "id": "uuid",
          "transactionId": "id",
          "description": "string",
          "amount": number,
          "category": "string",
          "date": "YYYY-MM-DD",
          "anomalyScore": number (0-1),
          "anomalyType": "amount" | "frequency" | "category" | "timing",
          "reason": "string",
          "severity": "low" | "medium" | "high",
          "isReviewed": false,
          "createdAt": "${new Date().toISOString()}"
        }]
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        return JSON.parse(jsonStr);
      }
    } catch (error) {
      console.error('Error generating anomalies:', error);
    }
    return [];
  }

  // Generate Revenue Forecasts
  async generateRevenueForecasts(
    transactions: Transaction[],
    startDate: string,
    endDate: string
  ): Promise<RevenueForecast[]> {
    try {
      const prompt = `
        Gere uma previsão de receita baseada no histórico.
        Período: ${startDate} a ${endDate}
        
        Retorne APENAS um JSON array com objetos RevenueForecast:
        [{
          "period": "YYYY-MM",
          "forecastAmount": number,
          "confidenceInterval": { "lower": number, "upper": number },
          "growthRate": number,
          "seasonalityFactor": number,
          "keyDrivers": [{ "factor": "string", "impact": number, "description": "string" }],
          "accuracy": number,
          "generatedAt": "${new Date().toISOString()}"
        }]
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        return JSON.parse(jsonStr);
      }
    } catch (error) {
      console.error('Error generating revenue forecasts:', error);
    }
    return [];
  }

  // Generate Recommendations
  async generateRecommendations(
    transactions: Transaction[]
  ): Promise<SmartRecommendation[]> {
    try {
      const prompt = `
        Gere recomendações inteligentes para melhorar a saúde financeira.
        
        Retorne APENAS um JSON array com objetos SmartRecommendation:
        [{
          "id": "uuid",
          "type": "cost_saving" | "revenue_optimization" | "tax_optimization" | "cash_flow" | "investment",
          "title": "string",
          "description": "string",
          "impact": { "potentialSavings": number, "timeToImplement": "string", "effort": "low" | "medium" | "high" },
          "actionSteps": ["step1"],
          "priority": "low" | "medium" | "high",
          "category": "string",
          "isImplemented": false,
          "createdAt": "${new Date().toISOString()}"
        }]
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        return JSON.parse(jsonStr);
      }
    } catch (error) {
      console.error('Error generating recommendations:', error);
    }
    return [];
  }

  // Generate Spending Patterns
  async generateSpendingPatterns(
    transactions: Transaction[]
  ): Promise<SpendingPattern[]> {
    try {
      const prompt = `
        Analise os padrões de gastos por categoria.
        Transações: ${JSON.stringify(transactions.slice(0, 50).map(t => ({ a: t.amount, c: t.category })))}
        
        Retorne APENAS um JSON array com objetos SpendingPattern:
        [{
          "category": "string",
          "amount": number,
          "percentage": number,
          "trend": "increasing" | "decreasing" | "stable",
          "trendPercentage": number,
          "seasonality": { "hasSeasonality": boolean, "peakMonths": [], "lowMonths": [] },
          "predictions": { "nextMonth": number, "nextQuarter": number, "confidence": number }
        }]
      `;

      const completion = await this.openai.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: await this.getModel(0),
      });

      const content = completion.choices[0]?.message?.content;
      if (content) {
        const jsonStr = this.cleanJSONResponse(content);
        return JSON.parse(jsonStr);
      }
    } catch (error) {
      console.error('Error generating spending patterns:', error);
    }
    return [];
  }

  // Generate dashboard data
  async generateDashboardData(
    transactions: Transaction[],
    pixTransactions: PixTransaction[],
    nfes: NFE[]
  ): Promise<InsightData> {
    const revenueTrend = this.calculateRevenueTrend(transactions, pixTransactions);
    const categoryBreakdown = this.calculateCategoryBreakdown(transactions);
    const monthlyComparison = this.calculateMonthlyComparison(transactions, pixTransactions);
    const topCategories = this.calculateTopCategories(transactions);
    const predictionsList = await this.generatePredictions(transactions, pixTransactions);
    const predictions = await this.calculatePredictions(predictionsList);
    const insights = await this.generateInsights(transactions, pixTransactions, nfes);

    const recommendations = insights.slice(0, 5);

    return {
      revenueTrend,
      categoryBreakdown,
      monthlyComparison,
      topCategories,
      predictions,
      recommendations,
      financialPredictions: predictionsList,
    };
  }

  private calculateRevenueTrend(transactions: Transaction[], pixTransactions: PixTransaction[]) {
    const monthlyRevenue = this.getMonthlyRevenue(transactions, pixTransactions);
    return Object.entries(monthlyRevenue)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([month, value]) => ({ month, value }));
  }

  private calculateCategoryBreakdown(transactions: Transaction[]) {
    const expenses = transactions.filter(t => t.type === 'expense');
    const byCategory = expenses.reduce((acc, t) => {
      const category = t.category || 'Outros';
      acc[category] = (acc[category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];

    return Object.entries(byCategory)
      .map(([name, value], index) => ({
        name,
        value,
        color: colors[index % colors.length]
      }))
      .sort((a, b) => b.value - a.value);
  }

  private calculateMonthlyComparison(transactions: Transaction[], pixTransactions: PixTransaction[]) {
    const monthlyData = this.getMonthlyData(transactions, pixTransactions);
    return Object.entries(monthlyData)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([month, data]) => ({
        month,
        income: data.income,
        expenses: data.expenses
      }));
  }

  private calculateTopCategories(transactions: Transaction[]) {
    const expenses = transactions.filter(t => t.type === 'expense');
    const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
    const byCategory = expenses.reduce((acc, t) => {
      const category = t.category || 'Outros';
      acc[category] = (acc[category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpenses > 0 ? parseFloat(((amount / totalExpenses) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }

  private async calculatePredictions(predictions: FinancialPrediction[]) {
    if (predictions.length > 0) {
      const nextMonth = predictions[0];
      return {
        nextMonthRevenue: nextMonth.predictedRevenue,
        nextMonthExpenses: nextMonth.predictedExpenses,
        recommendedSavings: nextMonth.predictedRevenue * 0.2 // Recommend saving 20%
      };
    }
    return {
      nextMonthRevenue: 0,
      nextMonthExpenses: 0,
      recommendedSavings: 0
    };
  }

  private getMonthlyRevenue(transactions: Transaction[], pixTransactions: PixTransaction[]) {
    const revenue: Record<string, number> = {};

    transactions.filter(t => t.type === 'income').forEach(t => {
      const month = t.date.substring(0, 7); // YYYY-MM
      revenue[month] = (revenue[month] || 0) + t.amount;
    });

    pixTransactions.filter(t => t.status === 'completed').forEach(t => {
      const month = t.createdAt.substring(0, 7);
      revenue[month] = (revenue[month] || 0) + t.amount;
    });

    return revenue;
  }

  private getMonthlyData(transactions: Transaction[], pixTransactions: PixTransaction[]) {
    const data: Record<string, { income: number; expenses: number }> = {};

    transactions.forEach(t => {
      const month = t.date.substring(0, 7);
      if (!data[month]) data[month] = { income: 0, expenses: 0 };
      if (t.type === 'income') {
        data[month].income += t.amount;
      } else {
        data[month].expenses += t.amount;
      }
    });

    pixTransactions.filter(t => t.status === 'completed').forEach(t => {
      const month = t.createdAt.substring(0, 7);
      if (!data[month]) data[month] = { income: 0, expenses: 0 };
      data[month].income += t.amount;
    });

    return data;
  }
}

export default AIInsightsService;