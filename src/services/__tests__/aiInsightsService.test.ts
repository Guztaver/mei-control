import AIInsightsService from '../aiInsightsService';
import OpenAI from 'openai';

// Mock OpenAI
const mockCreate = jest.fn();
jest.mock('openai', () => {
    return jest.fn().mockImplementation(() => ({
        chat: {
            completions: {
                create: mockCreate
            }
        }
    }));
});

describe('AIInsightsService', () => {
    beforeEach(() => {
        // Reset singleton
        (AIInsightsService as any).instance = null;
        mockCreate.mockReset();
    });

    it('should generate insights using OpenAI', async () => {
        mockCreate.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: JSON.stringify([
                            {
                                id: 'test-insight',
                                type: 'revenue',
                                title: 'Test Insight',
                                description: 'This is a test insight',
                                impact: 'high',
                                confidence: 90,
                                actionable: true,
                                suggestedActions: ['Action 1']
                            }
                        ])
                    }
                }
            ]
        });

        const service = AIInsightsService.getInstance();
        const transactions: any[] = [
            { date: '2023-01-01', amount: 100, type: 'income', description: 'Test Income' }
        ];
        const pixTransactions: any[] = [];
        const nfes: any[] = [];

        const insights = await service.generateInsights(transactions, pixTransactions, nfes);

        expect(insights).toHaveLength(1);
        expect(insights[0].title).toBe('Test Insight');
        expect(mockCreate).toHaveBeenCalled();
    });

    it('should generate financial health score using OpenAI', async () => {
        mockCreate.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: JSON.stringify({
                            overall: 85,
                            components: { cashFlow: 80, profitability: 90, liquidity: 85, growth: 70, efficiency: 80 },
                            trends: { direction: 'improving', change: 5, period: 'last_month' },
                            benchmarks: { industry: 75, region: 70, businessSize: 75 },
                            recommendations: ['Rec 1'],
                            calculatedAt: '2023-01-01'
                        })
                    }
                }
            ]
        });

        const service = AIInsightsService.getInstance();
        const transactions: any[] = [
            { date: '2023-01-01', amount: 1000, type: 'income', description: 'Test Income' },
            { date: '2023-01-02', amount: 500, type: 'expense', description: 'Test Expense' }
        ];
        const pixTransactions: any[] = [];
        const nfes: any[] = [];

        const healthScore = await service.generateFinancialHealth(transactions, pixTransactions, nfes);

        expect(healthScore.overall).toBe(85);
        expect(healthScore.components.profitability).toBe(90);
        expect(healthScore.recommendations).toContain('Rec 1');
        expect(healthScore.overall).toBe(85);
        expect(healthScore.components.profitability).toBe(90);
        expect(healthScore.recommendations).toContain('Rec 1');
    });

    it('should generate cash flow predictions', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: JSON.stringify([{ period: '2023-01', predictedIncome: 1000 }]) } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateCashFlowPredictions([], '2023-01', '2023-02');
        expect(result).toHaveLength(1);
        expect(result[0].predictedIncome).toBe(1000);
    });

    it('should generate expense anomalies', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: JSON.stringify([{ id: '1', description: 'Anomaly' }]) } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateExpenseAnomalies([]);
        expect(result).toHaveLength(1);
        expect(result[0].description).toBe('Anomaly');
    });

    it('should generate revenue forecasts', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: JSON.stringify([{ period: '2023-01', forecastAmount: 2000 }]) } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateRevenueForecasts([], '2023-01', '2023-02');
        expect(result).toHaveLength(1);
        expect(result[0].forecastAmount).toBe(2000);
    });

    it('should generate recommendations', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: JSON.stringify([{ title: 'Save Money' }]) } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateRecommendations([]);
        expect(result).toHaveLength(1);
        expect(result[0].title).toBe('Save Money');
    });

    it('should generate spending patterns', async () => {
        mockCreate.mockResolvedValue({
            choices: [{ message: { content: JSON.stringify([{ category: 'Food', amount: 500 }]) } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateSpendingPatterns([]);
        expect(result).toHaveLength(1);
        expect(result[0].category).toBe('Food');
    });

    it('should handle messy JSON responses with markdown and extra text', async () => {
        const messyResponse = `
          Here is the analysis you requested:
          
          # Cash Flow Analysis
          \`\`\`json
          [
            {
              "period": "2023-01",
              "predictedIncome": 1000,
              "predictedExpenses": 500,
              "predictedNetCashFlow": 500,
              "confidence": 0.8,
              "factors": [],
              "modelVersion": "v1",
              "generatedAt": "2023-01-01T00:00:00.000Z"
            }
          ]
          \`\`\`
          
          Hope this helps!
        `;

        mockCreate.mockResolvedValue({
            choices: [{ message: { content: messyResponse } }]
        });
        const service = AIInsightsService.getInstance();
        const result = await service.generateCashFlowPredictions([], '2023-01', '2023-02');
        expect(result).toHaveLength(1);
        expect(result[0].predictedIncome).toBe(1000);
    });
});
