import { Transaction } from '@/types/transaction';
import { PixTransaction } from '@/types/pix';
import { NFE } from '@/types/nfe';

export interface AIInsight {
  id: string;
  type: 'revenue' | 'expense' | 'cash_flow' | 'tax' | 'efficiency' | 'prediction' | 'opportunity';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  confidence: number; // 0-100
  actionable: boolean;
  suggestedActions?: string[];
  data?: any;
  createdAt: string;
}

export interface FinancialPrediction {
  period: string;
  predictedRevenue: number;
  predictedExpenses: number;
  predictedProfit: number;
  confidence: number;
  factors: Array<{
    name: string;
    impact: number;
    description: string;
  }>;
}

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

class AIInsightsService {
  private static instance: AIInsightsService;

  static getInstance(): AIInsightsService {
    if (!AIInsightsService.instance) {
      AIInsightsService.instance = new AIInsightsService();
    }
    return AIInsightsService.instance;
  }

  // Generate insights based on transaction data
  async generateInsights(
    transactions: Transaction[],
    pixTransactions: PixTransaction[],
    nfes: NFE[]
  ): Promise<AIInsight[]> {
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
    });
  }

  // Analyze revenue patterns and generate insights
  private analyzeRevenue(transactions: Transaction[], pixTransactions: PixTransaction[]): AIInsight[] {
    const insights: AIInsight[] = [];
    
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

  // Analyze cash flow
  async analyzeCashFlow(
    transactions: Transaction[],
    pixTransactions: PixTransaction[]
  ): Promise<CashFlowAnalysis> {
    const allTransactions = [
      ...transactions.map(t => ({ ...t, source: 'transaction' })),
      ...pixTransactions.filter(t => t.status === 'completed').map(t => ({
        ...t,
        type: 'income' as const,
        source: 'pix' as const,
        date: t.createdAt
      }))
    ];

    const currentBalance = allTransactions.reduce((sum, t) => {
      return sum + (t.type === 'income' ? t.amount : -t.amount);
    }, 0);

    // Project future cash flow based on patterns
    const projectedBalance = currentBalance * 1.05; // Simple 5% growth projection

    const riskLevel = projectedBalance < currentBalance * 0.9 ? 'high' :
                     projectedBalance < currentBalance * 0.95 ? 'medium' : 'low';

    const recommendations = [];
    if (riskLevel === 'high') {
      recommendations.push('Reduza despesas imediatamente');
      recommendations.push('Busque aumentar as receitas');
      recommendations.push('Considere uma linha de crédito emergencial');
    } else if (riskLevel === 'medium') {
      recommendations.push('Monitore o fluxo de caixa semanalmente');
      recommendations.push('Evite grandes despesas não planejadas');
    } else {
      recommendations.push('Mantenha o bom controle financeiro');
      recommendations.push('Considere investimentos de baixo risco');
    }

    return {
      currentBalance,
      projectedBalance,
      riskLevel,
      recommendations,
      cashFlowItems: [] // Would be populated with actual projected items
    };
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
}

export default AIInsightsService;