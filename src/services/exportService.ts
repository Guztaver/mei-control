import { Transaction } from '@/types/transaction';
import { PixTransaction } from '@/types/pix';
import { NFE } from '@/types/nfe';
import { formatCurrency, formatDate } from '@/utils/formatters';

export type ExportFormat = 'pdf' | 'excel' | 'csv';
export type ExportType = 'transactions' | 'pix' | 'nfe' | 'financial_report' | 'tax_report';

export interface ExportOptions {
  format: ExportFormat;
  type: ExportType;
  startDate?: string;
  endDate?: string;
  includeCharts?: boolean;
  includeSummary?: boolean;
  filters?: {
    categories?: string[];
    status?: string[];
    minAmount?: number;
    maxAmount?: number;
  };
}

export interface ExportResult {
  success: boolean;
  filePath?: string;
  fileName?: string;
  error?: string;
}

class ExportService {
  private static instance: ExportService;

  static getInstance(): ExportService {
    if (!ExportService.instance) {
      ExportService.instance = new ExportService();
    }
    return ExportService.instance;
  }

  // Main export method
  async exportData(
    data: {
      transactions?: Transaction[];
      pixTransactions?: PixTransaction[];
      nfes?: NFE[];
    },
    options: ExportOptions
  ): Promise<ExportResult> {
    try {
      switch (options.format) {
        case 'csv':
          return await this.exportToCSV(data, options);
        case 'excel':
          return await this.exportToExcel(data, options);
        case 'pdf':
          return await this.exportToPDF(data, options);
        default:
          throw new Error(`Unsupported format: ${options.format}`);
      }
    } catch (error) {
      console.error('Export error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown export error'
      };
    }
  }

  // Export to CSV
  private async exportToCSV(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): Promise<ExportResult> {
    let csvContent = '';
    let fileName = '';

    switch (options.type) {
      case 'transactions':
        csvContent = this.generateTransactionsCSV(data.transactions || [], options);
        fileName = `transactions_${this.getDateRangeString(options)}.csv`;
        break;
      case 'pix':
        csvContent = this.generatePixCSV(data.pixTransactions || [], options);
        fileName = `pix_transactions_${this.getDateRangeString(options)}.csv`;
        break;
      case 'nfe':
        csvContent = this.generateNFECsv(data.nfes || [], options);
        fileName = `nfe_${this.getDateRangeString(options)}.csv`;
        break;
      case 'financial_report':
        csvContent = this.generateFinancialReportCSV(data, options);
        fileName = `financial_report_${this.getDateRangeString(options)}.csv`;
        break;
      case 'tax_report':
        csvContent = this.generateTaxReportCSV(data, options);
        fileName = `tax_report_${this.getDateRangeString(options)}.csv`;
        break;
    }

    // In a real app, you would save the file to device storage
    // For now, we'll simulate the export
    console.log('CSV Content:', csvContent);
    
    return {
      success: true,
      filePath: `/storage/emulated/0/Documents/${fileName}`,
      fileName
    };
  }

  // Export to Excel
  private async exportToExcel(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): Promise<ExportResult> {
    // In a real app, you would use a library like xlsx to create Excel files
    // For now, we'll simulate the export
    const fileName = `${options.type}_report_${this.getDateRangeString(options)}.xlsx`;
    
    // Simulate Excel generation
    const workbookData = this.generateExcelData(data, options);
    console.log('Excel Data:', workbookData);
    
    return {
      success: true,
      filePath: `/storage/emulated/0/Documents/${fileName}`,
      fileName
    };
  }

  // Export to PDF
  private async exportToPDF(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): Promise<ExportResult> {
    // In a real app, you would use a library like react-native-pdf-lib or react-native-html-to-pdf
    // For now, we'll simulate the export
    const fileName = `${options.type}_report_${this.getDateRangeString(options)}.pdf`;
    
    // Simulate PDF generation
    const pdfContent = this.generatePDFContent(data, options);
    console.log('PDF Content:', pdfContent);
    
    return {
      success: true,
      filePath: `/storage/emulated/0/Documents/${fileName}`,
      fileName
    };
  }

  // CSV Generators
  private generateTransactionsCSV(transactions: Transaction[], options: ExportOptions): string {
    const headers = [
      'Data',
      'Descrição',
      'Categoria',
      'Valor',
      'Tipo',
      'Método de Pagamento',
      'Status'
    ];

    const filteredTransactions = this.filterTransactions(transactions, options);

    const rows = filteredTransactions.map(transaction => [
      formatDate(transaction.date),
      `"${transaction.description || 'Sem descrição'}"`,
      `"${transaction.category || 'Sem categoria'}"`,
      transaction.amount.toString(),
      transaction.type === 'income' ? 'Receita' : 'Despesa',
      `"${transaction.paymentMethod || 'Não informado'}"`,
      'Concluído'
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private generatePixCSV(pixTransactions: PixTransaction[], options: ExportOptions): string {
    const headers = [
      'Data',
      'Descrição',
      'Destinatário',
      'Banco',
      'Valor',
      'Taxa',
      'Status',
      'ID da Transação'
    ];

    const filteredTransactions = this.filterPixTransactions(pixTransactions, options);

    const rows = filteredTransactions.map(transaction => [
      formatDate(transaction.createdAt),
      `"${transaction.description || 'Transferência PIX'}"`,
      `"${transaction.recipientName}"`,
      `"${transaction.recipientBank}"`,
      transaction.amount.toString(),
      transaction.fee.toString(),
      this.getPixStatusText(transaction.status),
      transaction.transactionId
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private generateNFECsv(nfes: NFE[], options: ExportOptions): string {
    const headers = [
      'Número',
      'Série',
      'Data de Emissão',
      'Destinatário',
      'Valor Total',
      'Status',
      'Chave de Acesso'
    ];

    const filteredNFEs = this.filterNFEs(nfes, options);

    const rows = filteredNFEs.map(nfe => [
      nfe.number,
      nfe.series,
      formatDate(nfe.issueDate),
      `"${nfe.recipient.name}"`,
      nfe.totalValue.toString(),
      this.getNFEStatusText(nfe.status),
      nfe.accessKey
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private generateFinancialReportCSV(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[] },
    options: ExportOptions
  ): string {
    const transactions = data.transactions || [];
    const pixTransactions = data.pixTransactions || [];
    
    const allTransactions = [
      ...transactions.map(t => ({ ...t, source: 'transaction' })),
      ...pixTransactions.filter(t => t.status === 'completed').map(t => ({
        ...t,
        type: 'income' as const,
        source: 'pix' as const,
        date: t.createdAt,
        description: t.description || 'Transferência PIX',
        category: 'PIX',
        paymentMethod: 'PIX'
      }))
    ];

    const filteredTransactions = this.filterTransactions(allTransactions, options);

    // Summary section
    const totalIncome = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const netBalance = totalIncome - totalExpenses;

    let csvContent = 'RESUMO FINANCEIRO\n';
    csvContent += `Período,${this.getDateRangeString(options)}\n`;
    csvContent += `Total Receitas,${formatCurrency(totalIncome)}\n`;
    csvContent += `Total Despesas,${formatCurrency(totalExpenses)}\n`;
    csvContent += `Saldo Líquido,${formatCurrency(netBalance)}\n\n`;

    // Transactions section
    csvContent += 'TRANSAÇÕES DETALHADAS\n';
    csvContent += 'Data,Descrição,Categoria,Valor,Tipo,Método de Pagamento\n';

    filteredTransactions.forEach(transaction => {
      csvContent += `${formatDate(transaction.date)},"${transaction.description}","${transaction.category}",${transaction.amount},${transaction.type === 'income' ? 'Receita' : 'Despesa'},"${transaction.paymentMethod}"\n`;
    });

    return csvContent;
  }

  private generateTaxReportCSV(
    data: { transactions?: Transaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): string {
    const transactions = data.transactions || [];
    const nfes = data.nfes || [];

    const incomeTransactions = transactions.filter(t => t.type === 'income');
    const totalRevenue = incomeTransactions.reduce((sum, t) => sum + t.amount, 0);

    const authorizedNFEs = nfes.filter(nfe => nfe.status === 'authorized');
    const nfeTotal = authorizedNFEs.reduce((sum, nfe) => sum + nfe.totalValue, 0);

    // MEI tax calculation (simplified)
    const dasTax = totalRevenue * 0.06;

    let csvContent = 'RELATÓRIO TRIBUTÁRIO\n';
    csvContent += `Período,${this.getDateRangeString(options)}\n\n`;
    
    csvContent += 'RESUMO DE RECEITAS\n';
    csvContent += `Receitas Totais,${formatCurrency(totalRevenue)}\n`;
    csvContent += `Total NF-e Emitidas,${formatCurrency(nfeTotal)}\n\n`;

    csvContent += 'CÁLCULO DE IMPOSTOS\n';
    csvContent += `Alíquota MEI,6%\n`;
    csvContent += `DAS Mensal,${formatCurrency(dasTax)}\n\n`;

    csvContent += 'DETALHES DAS NF-e\n';
    csvContent += 'Número,Série,Data,Valor,Status\n';

    authorizedNFEs.forEach(nfe => {
      csvContent += `${nfe.number},${nfe.series},${formatDate(nfe.issueDate)},${nfe.totalValue},${this.getNFEStatusText(nfe.status)}\n`;
    });

    return csvContent;
  }

  // Excel data generator
  private generateExcelData(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): any {
    // In a real app, this would generate structured data for Excel library
    return {
      worksheets: [
        {
          name: 'Resumo',
          data: this.generateSummaryData(data, options)
        },
        {
          name: 'Transações',
          data: this.generateTransactionsData(data.transactions || [], options)
        },
        {
          name: 'PIX',
          data: this.generatePixData(data.pixTransactions || [], options)
        }
      ]
    };
  }

  // PDF content generator
  private generatePDFContent(
    data: { transactions?: Transaction[]; pixTransactions?: PixTransaction[]; nfes?: NFE[] },
    options: ExportOptions
  ): string {
    // In a real app, this would generate HTML or PDF content
    return `
      <html>
        <head>
          <title>Relatório ${options.type}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #2E7D32; }
            table { border-collapse: collapse; width: 100%; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <h1>Relatório ${options.type}</h1>
          <p>Período: ${this.getDateRangeString(options)}</p>
          <table>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Valor</th>
            </tr>
            <!-- Table rows would be generated here -->
          </table>
        </body>
      </html>
    `;
  }

  // Helper methods
  private filterTransactions(transactions: Transaction[], options: ExportOptions): Transaction[] {
    let filtered = [...transactions];

    // Date filter
    if (options.startDate) {
      filtered = filtered.filter(t => new Date(t.date) >= new Date(options.startDate!));
    }
    if (options.endDate) {
      filtered = filtered.filter(t => new Date(t.date) <= new Date(options.endDate!));
    }

    // Category filter
    if (options.filters?.categories?.length) {
      filtered = filtered.filter(t => 
        t.category && options.filters!.categories!.includes(t.category)
      );
    }

    // Amount filter
    if (options.filters?.minAmount !== undefined) {
      filtered = filtered.filter(t => t.amount >= options.filters!.minAmount!);
    }
    if (options.filters?.maxAmount !== undefined) {
      filtered = filtered.filter(t => t.amount <= options.filters!.maxAmount!);
    }

    return filtered;
  }

  private filterPixTransactions(transactions: PixTransaction[], options: ExportOptions): PixTransaction[] {
    let filtered = [...transactions];

    // Date filter
    if (options.startDate) {
      filtered = filtered.filter(t => new Date(t.createdAt) >= new Date(options.startDate!));
    }
    if (options.endDate) {
      filtered = filtered.filter(t => new Date(t.createdAt) <= new Date(options.endDate!));
    }

    // Status filter
    if (options.filters?.status?.length) {
      filtered = filtered.filter(t => options.filters!.status!.includes(t.status));
    }

    // Amount filter
    if (options.filters?.minAmount !== undefined) {
      filtered = filtered.filter(t => t.amount >= options.filters!.minAmount!);
    }
    if (options.filters?.maxAmount !== undefined) {
      filtered = filtered.filter(t => t.amount <= options.filters!.maxAmount!);
    }

    return filtered;
  }

  private filterNFEs(nfes: NFE[], options: ExportOptions): NFE[] {
    let filtered = [...nfes];

    // Date filter
    if (options.startDate) {
      filtered = filtered.filter(nfe => new Date(nfe.issueDate) >= new Date(options.startDate!));
    }
    if (options.endDate) {
      filtered = filtered.filter(nfe => new Date(nfe.issueDate) <= new Date(options.endDate!));
    }

    // Status filter
    if (options.filters?.status?.length) {
      filtered = filtered.filter(nfe => options.filters!.status!.includes(nfe.status));
    }

    return filtered;
  }

  private getDateRangeString(options: ExportOptions): string {
    if (options.startDate && options.endDate) {
      return `${formatDate(options.startDate)}_a_${formatDate(options.endDate)}`;
    }
    return new Date().toISOString().split('T')[0];
  }

  private getPixStatusText(status: PixTransaction['status']): string {
    switch (status) {
      case 'pending': return 'Pendente';
      case 'completed': return 'Concluído';
      case 'failed': return 'Falhou';
      case 'refunded': return 'Estornado';
      default: return status;
    }
  }

  private getNFEStatusText(status: NFE['status']): string {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending': return 'Pendente';
      case 'authorized': return 'Autorizada';
      case 'rejected': return 'Rejeitada';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  }

  private generateSummaryData(data: any, options: ExportOptions): any[] {
    // Generate summary data for Excel
    return [
      ['Métrica', 'Valor'],
      ['Total de Transações', (data.transactions?.length || 0) + (data.pixTransactions?.length || 0)],
      ['Total de NF-e', data.nfes?.length || 0],
      ['Período', this.getDateRangeString(options)]
    ];
  }

  private generateTransactionsData(transactions: Transaction[], options: ExportOptions): any[] {
    const filtered = this.filterTransactions(transactions, options);
    
    const headers = ['Data', 'Descrição', 'Categoria', 'Valor', 'Tipo', 'Método'];
    const rows = filtered.map(t => [
      formatDate(t.date),
      t.description || 'Sem descrição',
      t.category || 'Sem categoria',
      t.amount,
      t.type === 'income' ? 'Receita' : 'Despesa',
      t.paymentMethod || 'Não informado'
    ]);

    return [headers, ...rows];
  }

  private generatePixData(transactions: PixTransaction[], options: ExportOptions): any[] {
    const filtered = this.filterPixTransactions(transactions, options);
    
    const headers = ['Data', 'Destinatário', 'Valor', 'Status', 'Taxa'];
    const rows = filtered.map(t => [
      formatDate(t.createdAt),
      t.recipientName,
      t.amount,
      this.getPixStatusText(t.status),
      t.fee
    ]);

    return [headers, ...rows];
  }
}

export default ExportService;