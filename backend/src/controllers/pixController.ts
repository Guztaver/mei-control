import { Response } from 'express';
import { AuthRequest } from '@/middleware/auth';
import { pixService } from '@/services/pixService';
import { 
  pixKeySchema, 
  pixTransactionSchema, 
  pixQRCodeSchema, 
  pixSettingsSchema 
} from '@/utils/validation';

export class PixController {
  // PIX Keys
  async createPixKey(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const keyData = req.body;
      const pixKey = await pixService.createPixKey(userId, keyData);

      res.status(201).json({
        success: true,
        data: pixKey,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to create PIX key',
      });
    }
  }

  async getPixKeys(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const pixKeys = await pixService.getPixKeys(userId);

      res.json({
        success: true,
        data: pixKeys,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX keys',
      });
    }
  }

  async updatePixKey(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const keyData = req.body;
      const pixKey = await pixService.updatePixKey(id, userId, keyData);

      res.json({
        success: true,
        data: pixKey,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to update PIX key',
      });
    }
  }

  async deletePixKey(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      await pixService.deletePixKey(id, userId);

      res.json({
        success: true,
        message: 'PIX key deleted successfully',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to delete PIX key',
      });
    }
  }

  // PIX Transactions
  async createPixTransaction(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const transactionData = req.body;
      const transaction = await pixService.createPixTransaction(userId, transactionData);

      res.status(201).json({
        success: true,
        data: transaction,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to create PIX transaction',
      });
    }
  }

  async getPixTransactions(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const {
        limit = 50,
        offset = 0,
        status,
        type,
        startDate,
        endDate,
      } = req.query;

      const options = {
        limit: Number(limit),
        offset: Number(offset),
        status: status as string,
        type: type as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      };

      const transactions = await pixService.getPixTransactions(userId, options);

      res.json({
        success: true,
        data: transactions,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX transactions',
      });
    }
  }

  async getPixTransaction(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const transaction = await pixService.getPixTransaction(id, userId);

      if (!transaction) {
        return res.status(404).json({
          success: false,
          error: 'PIX transaction not found',
        });
      }

      res.json({
        success: true,
        data: transaction,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX transaction',
      });
    }
  }

  async updatePixTransactionStatus(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;
      const { status } = req.body;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const transaction = await pixService.updatePixTransactionStatus(id, userId, status);

      res.json({
        success: true,
        data: transaction,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to update PIX transaction status',
      });
    }
  }

  // PIX QR Codes
  async createPixQRCode(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const qrData = req.body;
      const qrCode = await pixService.createPixQRCode(userId, qrData);

      res.status(201).json({
        success: true,
        data: qrCode,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to create PIX QR code',
      });
    }
  }

  async getPixQRCodes(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const qrCodes = await pixService.getPixQRCodes(userId);

      res.json({
        success: true,
        data: qrCodes,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX QR codes',
      });
    }
  }

  async markQRCodeAsUsed(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      await pixService.markQRCodeAsUsed(id, userId);

      res.json({
        success: true,
        message: 'QR code marked as used',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to mark QR code as used',
      });
    }
  }

  // PIX Settings
  async getPixSettings(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const settings = await pixService.getPixSettings(userId);

      res.json({
        success: true,
        data: settings,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX settings',
      });
    }
  }

  async updatePixSettings(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const settingsData = req.body;
      const settings = await pixService.updatePixSettings(userId, settingsData);

      res.json({
        success: true,
        data: settings,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to update PIX settings',
      });
    }
  }

  // PIX Limits and Statistics
  async getPixLimits(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const limits = await pixService.getPixLimits(userId);

      res.json({
        success: true,
        data: limits,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX limits',
      });
    }
  }

  async getPixStats(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const stats = await pixService.getPixStats(userId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX statistics',
      });
    }
  }

  // PIX Balance
  async getPixBalance(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const balance = await pixService.getPixBalance(userId);

      res.json({
        success: true,
        data: balance,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch PIX balance',
      });
    }
  }

  // Provider Information
  async getProviderInfo(req: AuthRequest, res: Response) {
    try {
      const providerInfo = await pixService.getProviderInfo();

      res.json({
        success: true,
        data: providerInfo,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch provider information',
      });
    }
  }

  // Transaction Status Synchronization
  async syncTransactionStatus(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const updated = await pixService.syncTransactionStatus(userId, id);

      res.json({
        success: true,
        data: {
          updated,
          message: updated ? 'Transaction status synchronized' : 'No status changes found',
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to synchronize transaction status',
      });
    }
  }

  // Test Provider Connection
  async testProviderConnection(req: AuthRequest, res: Response) {
    try {
      const providerInfo = await pixService.getProviderInfo();

      res.json({
        success: true,
        data: {
          connected: providerInfo.available,
          provider: providerInfo.name,
          environment: providerInfo.environment,
          limits: providerInfo.limits,
          message: providerInfo.available
            ? 'Provider connection successful'
            : 'Provider connection failed',
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to test provider connection',
        data: {
          connected: false,
          message: 'Provider connection test failed',
        },
      });
    }
  }
}

export const pixController = new PixController();