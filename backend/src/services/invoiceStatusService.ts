import { PrismaClient } from '@prisma/client';

interface InvoiceStatusUpdate {
  invoiceId: string;
  status: 'pending' | 'paid' | 'cancelled' | 'overdue';
  reason?: string;
  nfeNumber?: string;
  xmlUrl?: string;
  pdfUrl?: string;
}

interface InvoiceStatusHistory {
  id: string;
  invoiceId: string;
  fromStatus: string;
  toStatus: string;
  reason?: string;
  changedAt: Date;
  changedBy: string; // userId or 'system'
}

class InvoiceStatusService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * Update invoice status with validation and history tracking
   */
  async updateInvoiceStatus(update: InvoiceStatusUpdate, userId: string): Promise<{
    success: boolean;
    invoice?: any;
    error?: string;
  }> {
    try {
      // Get current invoice
      const currentInvoice = await this.prisma.invoice.findUnique({
        where: { id: update.invoiceId },
      });

      if (!currentInvoice) {
        return { success: false, error: 'Invoice not found' };
      }

      // Validate status transition
      const transitionValidation = this.validateStatusTransition(
        currentInvoice.status,
        update.status
      );

      if (!transitionValidation.isValid) {
        return { success: false, error: transitionValidation.error };
      }

      // Update invoice status
      const updatedInvoice = await this.prisma.invoice.update({
        where: { id: update.invoiceId },
        data: {
          status: update.status,
          xmlUrl: update.xmlUrl,
        },
      });

      // Record status change in history (in a real implementation, you'd have a separate table)
      await this.recordStatusChange({
        invoiceId: update.invoiceId,
        fromStatus: currentInvoice.status,
        toStatus: update.status,
        reason: update.reason,
        changedBy: userId,
      });

      return { success: true, invoice: updatedInvoice };
    } catch (error) {
      console.error('Error updating invoice status:', error);
      return { success: false, error: 'Internal error updating status' };
    }
  }

  /**
   * Validate if status transition is allowed
   */
  private validateStatusTransition(
    fromStatus: string,
    toStatus: string
  ): { isValid: boolean; error?: string } {
    const allowedTransitions: { [key: string]: string[] } = {
      'pending': ['paid', 'cancelled', 'overdue'],
      'paid': ['cancelled'],
      'cancelled': [], // Cannot change from cancelled
      'overdue': ['paid', 'cancelled'],
    };

    if (!allowedTransitions[fromStatus]?.includes(toStatus)) {
      return {
        isValid: false,
        error: `Cannot transition from ${fromStatus} to ${toStatus}`,
      };
    }

    return { isValid: true };
  }

  /**
   * Record status change in history
   */
  private async recordStatusChange(change: {
    invoiceId: string;
    fromStatus: string;
    toStatus: string;
    reason?: string;
    changedBy: string;
  }): Promise<void> {
    // In a real implementation, you'd save this to a status_history table
    console.log('Status change recorded:', {
      ...change,
      changedAt: new Date(),
    });
  }

  /**
   * Check and update overdue invoices
   */
  async updateOverdueInvoices(): Promise<{ updated: number }> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const overdueInvoices = await this.prisma.invoice.updateMany({
        where: {
          status: 'pending',
          dueDate: {
            lt: today,
          },
        },
        data: {
          status: 'overdue',
        },
      });

      return { updated: overdueInvoices.count };
    } catch (error) {
      console.error('Error updating overdue invoices:', error);
      return { updated: 0 };
    }
  }

  /**
   * Get invoice status with additional context
   */
  async getInvoiceStatusWithContext(invoiceId: string): Promise<{
    status: string;
    canGenerateNFE: boolean;
    canCancel: boolean;
    canEdit: boolean;
    nextActions: string[];
    warnings?: string[];
  }> {
    try {
      const invoice = await this.prisma.invoice.findUnique({
        where: { id: invoiceId },
      });

      if (!invoice) {
        throw new Error('Invoice not found');
      }

      const context = this.getStatusContext(invoice.status, invoice);
      return context;
    } catch (error) {
      console.error('Error getting invoice status context:', error);
      throw error;
    }
  }

  /**
   * Get status context with available actions
   */
  private getStatusContext(status: string, invoice: any): {
    status: string;
    canGenerateNFE: boolean;
    canCancel: boolean;
    canEdit: boolean;
    nextActions: string[];
    warnings?: string[];
  } {
    const baseContext = {
      status,
      canGenerateNFE: false,
      canCancel: false,
      canEdit: false,
      nextActions: [] as string[],
    };

    switch (status) {
      case 'pending':
        return {
          ...baseContext,
          canGenerateNFE: !!(invoice.clientName && invoice.clientCnpj),
          canCancel: true,
          canEdit: true,
          nextActions: ['Gerar NF-e', 'Cancelar', 'Editar'],
          warnings: invoice.dueDate && new Date(invoice.dueDate) < new Date() 
            ? ['Esta fatura está vencida'] 
            : undefined,
        };

      case 'paid':
        return {
          ...baseContext,
          canCancel: true,
          canEdit: false,
          nextActions: ['Visualizar NF-e', 'Cancelar NF-e'],
        };

      case 'cancelled':
        return {
          ...baseContext,
          canGenerateNFE: false,
          canCancel: false,
          canEdit: false,
          nextActions: ['Visualizar'],
        };

      case 'overdue':
        return {
          ...baseContext,
          canGenerateNFE: !!(invoice.clientName && invoice.clientCnpj),
          canCancel: true,
          canEdit: true,
          nextActions: ['Gerar NF-e', 'Cancelar', 'Editar'],
          warnings: ['Esta fatura está vencida'],
        };

      default:
        return baseContext;
    }
  }

  /**
   * Get status statistics for dashboard
   */
  async getStatusStatistics(userId: string): Promise<{
    total: number;
    pending: number;
    paid: number;
    cancelled: number;
    overdue: number;
    totalValue: number;
    pendingValue: number;
    paidValue: number;
  }> {
    try {
      const invoices = await this.prisma.invoice.findMany({
        where: { userId },
      });

      const stats = {
        total: invoices.length,
        pending: 0,
        paid: 0,
        cancelled: 0,
        overdue: 0,
        totalValue: 0,
        pendingValue: 0,
        paidValue: 0,
      };

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      invoices.forEach(invoice => {
        const amount = Number(invoice.amount);
        stats.totalValue += amount;

        switch (invoice.status) {
          case 'pending':
            stats.pending++;
            stats.pendingValue += amount;
            if (invoice.dueDate && new Date(invoice.dueDate) < today) {
              stats.overdue++;
            }
            break;
          case 'paid':
            stats.paid++;
            stats.paidValue += amount;
            break;
          case 'cancelled':
            stats.cancelled++;
            break;
          case 'overdue':
            stats.overdue++;
            stats.pendingValue += amount;
            break;
        }
      });

      return stats;
    } catch (error) {
      console.error('Error getting status statistics:', error);
      throw error;
    }
  }

  /**
   * Get invoices by status with filters
   */
  async getInvoicesByStatus(
    userId: string,
    status?: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      clientName?: string;
      minAmount?: number;
      maxAmount?: number;
    }
  ): Promise<any[]> {
    try {
      const whereClause: any = { userId };

      if (status && status !== 'all') {
        whereClause.status = status;
      }

      if (filters) {
        if (filters.startDate || filters.endDate) {
          whereClause.issueDate = {};
          if (filters.startDate) {
            whereClause.issueDate.gte = new Date(filters.startDate);
          }
          if (filters.endDate) {
            whereClause.issueDate.lte = new Date(filters.endDate);
          }
        }

        if (filters.clientName) {
          whereClause.clientName = {
            contains: filters.clientName,
            mode: 'insensitive',
          };
        }

        if (filters.minAmount || filters.maxAmount) {
          whereClause.amount = {};
          if (filters.minAmount) {
            whereClause.amount.gte = filters.minAmount;
          }
          if (filters.maxAmount) {
            whereClause.amount.lte = filters.maxAmount;
          }
        }
      }

      const invoices = await this.prisma.invoice.findMany({
        where: whereClause,
        orderBy: { issueDate: 'desc' },
      });

      return invoices;
    } catch (error) {
      console.error('Error getting invoices by status:', error);
      throw error;
    }
  }
}

export { InvoiceStatusService, type InvoiceStatusUpdate, type InvoiceStatusHistory };