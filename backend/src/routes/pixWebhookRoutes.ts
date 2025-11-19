import { Router } from "express";
import { pixWebhookController } from "@/controllers/pixWebhookController";
import { PixConfig } from "@/services/config/pixConfig";
import { createHmac } from 'crypto';

const router: ReturnType<typeof Router> = Router();

// Webhook signature validation middleware
const validateWebhookSignature = (req: any, res: any, next: any) => {
  // Skip validation in development or if no secret is configured
  if (!PixConfig.isProduction() || !PixConfig.getWebhookSecret()) {
    return next();
  }

  const signature = req.headers['x-starkbank-signature'];
  const payload = JSON.stringify(req.body);

  if (!signature) {
    return res.status(401).json({
      success: false,
      error: 'Missing webhook signature',
    });
  }

  // Validate signature
  const webhookSecret = PixConfig.getWebhookSecret();
  const expectedSignature = createHmac('sha256', webhookSecret)
    .update(payload)
    .digest('base64');

  if (signature !== expectedSignature) {
    console.warn('Invalid webhook signature received');
    return res.status(401).json({
      success: false,
      error: 'Invalid webhook signature',
    });
  }

  next();
};

// Main webhook endpoint
router.post(
  "/",
  validateWebhookSignature,
  pixWebhookController.handleWebhook
);

// Webhook verification for provider setup
router.get(
  "/verify",
  pixWebhookController.verifyWebhook
);

// Test webhook endpoint (development only)
router.post(
  "/test",
  pixWebhookController.testWebhook
);

export { router as pixWebhookRoutes };