import { Response } from 'express';
import { Request } from 'express';
import { pixService } from '@/services/pixService';
import { PixConfig } from '@/services/config/pixConfig';

export interface PixWebhookRequest extends Request {
  headers: {
    'x-starkbank-signature'?: string;
    'content-type'?: string;
  };
  body: {
    event: string;
    data: any;
    subscription?: string;
    created?: string;
  };
}

export class PixWebhookController {
  /**
   * Handle PIX webhook events from providers
   */
  async handleWebhook(req: PixWebhookRequest, res: Response) {
    try {
      const signature = req.headers['x-starkbank-signature'] || '';
      const payload = JSON.stringify(req.body);

      // Validate webhook signature
      const webhookSecret = PixConfig.getWebhookSecret();
      if (!webhookSecret) {
        console.error('Webhook secret not configured');
        return res.status(500).json({
          success: false,
          error: 'Webhook configuration error',
        });
      }

      // Basic signature validation (simplified for development)
      if (!signature && PixConfig.isProduction()) {
        return res.status(401).json({
          success: false,
          error: 'Missing webhook signature',
        });
      }

      // Log the webhook event
      console.log('PIX Webhook Event:', {
        event: req.body.event,
        timestamp: req.body.created,
        signature: signature ? 'present' : 'missing',
      });

      // Process the webhook event
      // Note: In a real implementation, you'd identify the user by webhook subscription
      // For now, we'll process it as a system event
      const success = await pixService.processWebhookEvent('system', {
        payload,
        signature,
        type: req.body.event,
        data: req.body.data,
        timestamp: req.body.created ? new Date(req.body.created) : new Date(),
      });

      if (success) {
        res.status(200).json({
          success: true,
          message: 'Webhook processed successfully',
        });
      } else {
        res.status(400).json({
          success: false,
          error: 'Failed to process webhook event',
        });
      }
    } catch (error: any) {
      console.error('Webhook processing error:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
      });
    }
  }

  /**
   * Verify webhook endpoint for provider setup
   */
  async verifyWebhook(req: Request, res: Response) {
    try {
      const challenge = req.query['challenge'] as string;

      if (!challenge) {
        return res.status(400).json({
          success: false,
          error: 'Challenge parameter required',
        });
      }

      // Return the challenge to verify webhook ownership
      res.status(200).send(challenge);
    } catch (error: any) {
      console.error('Webhook verification error:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Verification failed',
      });
    }
  }

  /**
   * Test webhook endpoint
   */
  async testWebhook(req: Request, res: Response) {
    try {
      const { event, data } = req.body;

      if (!event || !data) {
        return res.status(400).json({
          success: false,
          error: 'Event and data are required',
        });
      }

      // Create a test webhook event
      const testEvent = {
        payload: JSON.stringify({ event, data }),
        signature: 'test-signature',
        type: event,
        data,
        timestamp: new Date(),
      };

      // Process the test event
      const success = await pixService.processWebhookEvent('test-user', testEvent);

      res.json({
        success,
        message: success ? 'Test webhook processed successfully' : 'Test webhook processing failed',
      });
    } catch (error: any) {
      console.error('Test webhook error:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Test webhook failed',
      });
    }
  }
}

export const pixWebhookController = new PixWebhookController();