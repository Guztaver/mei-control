import { Router } from "express";
import { insightsController } from "@/controllers/insightsController";
import { authenticate } from "@/middleware/auth";

const router: ReturnType<typeof Router> = Router();

// All insights routes require authentication
router.use(authenticate);

// @route   GET /api/insights
// @desc    Get all insights for a user
// @access  Private
router.get("/", insightsController.getInsights);

// @route   GET /api/insights/:id
// @desc    Get single insight
// @access  Private
router.get("/:id", insightsController.getInsight);

// @route   PUT /api/insights/:id/read
// @desc    Mark insight as read
// @access  Private
router.put("/:id/read", insightsController.markInsightAsRead);

// @route   DELETE /api/insights/:id
// @desc    Delete insight
// @access  Private
router.delete("/:id", insightsController.deleteInsight);

// @route   GET /api/insights/metrics
// @desc    Get financial metrics
// @access  Private
router.get("/metrics/financial", insightsController.getFinancialMetrics);

// @route   GET /api/insights/categories
// @desc    Get expense categories breakdown
// @access  Private
router.get("/categories/expense", insightsController.getExpenseCategories);

export { router as insightsRoutes };
