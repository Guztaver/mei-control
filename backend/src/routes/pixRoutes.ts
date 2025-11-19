import { Router } from "express";
import { pixController } from "@/controllers/pixController";
import { authenticate } from "@/middleware/auth";
import { validateRequest } from "@/middleware/validation";
import {
  pixKeySchema,
  pixTransactionSchema,
  pixQRCodeSchema,
  pixSettingsSchema,
} from "@/utils/validation";

const router: ReturnType<typeof Router> = Router();

// PIX Keys Routes
router.post(
  "/keys",
  authenticate,
  validateRequest(pixKeySchema),
  pixController.createPixKey
);

router.get("/keys", authenticate, pixController.getPixKeys);

router.put(
  "/keys/:id",
  authenticate,
  validateRequest(pixKeySchema.partial()),
  pixController.updatePixKey
);

router.delete("/keys/:id", authenticate, pixController.deletePixKey);

// PIX Transactions Routes
router.post(
  "/transactions",
  authenticate,
  validateRequest(pixTransactionSchema),
  pixController.createPixTransaction
);

router.get("/transactions", authenticate, pixController.getPixTransactions);

router.get("/transactions/:id", authenticate, pixController.getPixTransaction);

router.put(
  "/transactions/:id/status",
  authenticate,
  pixController.updatePixTransactionStatus
);

// PIX QR Codes Routes
router.post(
  "/qrcodes",
  authenticate,
  validateRequest(pixQRCodeSchema),
  pixController.createPixQRCode
);

router.get("/qrcodes", authenticate, pixController.getPixQRCodes);

router.put("/qrcodes/:id/use", authenticate, pixController.markQRCodeAsUsed);

// PIX Settings Routes
router.get("/settings", authenticate, pixController.getPixSettings);

router.put(
  "/settings",
  authenticate,
  validateRequest(pixSettingsSchema.partial()),
  pixController.updatePixSettings
);

// PIX Limits and Statistics Routes
router.get("/limits", authenticate, pixController.getPixLimits);

router.get("/stats", authenticate, pixController.getPixStats);

// PIX Balance and Provider Routes
router.get("/balance", authenticate, pixController.getPixBalance);

router.get("/provider", authenticate, pixController.getProviderInfo);

router.get("/test", authenticate, pixController.testProviderConnection);

router.put(
  "/transactions/:id/sync",
  authenticate,
  pixController.syncTransactionStatus
);

export { router as pixRoutes };