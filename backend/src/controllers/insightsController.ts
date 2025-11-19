import { PrismaClient } from "@prisma/client";
import type { Response } from "express";
import type { AuthRequest } from "@/middleware/auth";
import { asyncHandler } from "@/middleware/errorHandler";
import {
	AIInsightQueryParamsSchema,
	buildAIInsightWhereClause,
	MetricsQueryParamsSchema,
} from "@/types/prisma.types";

const prisma = new PrismaClient();

// @desc    Get all insights for a user
// @route   GET /api/insights
// @access  Private
export const getInsights = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate and parse query parameters
		const queryParams = AIInsightQueryParamsSchema.parse(req.query);

		// Build type-safe where clause
		const where = buildAIInsightWhereClause(userId, queryParams);

		const insights = await prisma.aIInsight.findMany({
			where,
			orderBy: { createdAt: "desc" },
		});

		res.json({
			success: true,
			data: insights,
		});
	},
);

// @desc    Get single insight
// @route   GET /api/insights/:id
// @access  Private
export const getInsight = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		const insight = await prisma.aIInsight.findFirst({
			where: { id, userId },
		});

		if (!insight) {
			return res.status(404).json({
				success: false,
				error: "Insight not found",
			});
		}

		res.json({
			success: true,
			data: insight,
		});
	},
);

// @desc    Mark insight as read
// @route   PUT /api/insights/:id/read
// @access  Private
export const markInsightAsRead = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		const insight = await prisma.aIInsight.findFirst({
			where: { id, userId },
		});

		if (!insight) {
			return res.status(404).json({
				success: false,
				error: "Insight not found",
			});
		}

		const updatedInsight = await prisma.aIInsight.update({
			where: { id },
			data: { isRead: true },
		});

		res.json({
			success: true,
			data: updatedInsight,
		});
	},
);

// @desc    Delete insight
// @route   DELETE /api/insights/:id
// @access  Private
export const deleteInsight = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		// Check if insight exists and belongs to user
		const existingInsight = await prisma.aIInsight.findFirst({
			where: { id, userId },
		});

		if (!existingInsight) {
			return res.status(404).json({
				success: false,
				error: "Insight not found",
			});
		}

		await prisma.aIInsight.delete({
			where: { id },
		});

		res.json({
			success: true,
			message: "Insight deleted successfully",
		});
	},
);

// @desc    Get financial metrics
// @route   GET /api/insights/metrics/financial
// @access  Private
export const getFinancialMetrics = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;

		// Validate and parse query parameters
		const queryParams = MetricsQueryParamsSchema.parse(req.query);

		// Default to current month if no period provided
		const currentPeriod =
			queryParams.period || new Date().toISOString().slice(0, 7);
		const startDate = new Date(`${currentPeriod}-01`);
		const endDate = new Date(`${currentPeriod}-31`);

		// Previous month for comparison
		const previousPeriod = new Date(startDate);
		previousPeriod.setMonth(previousPeriod.getMonth() - 1);
		const previousStartDate = new Date(
			previousPeriod.getFullYear(),
			previousPeriod.getMonth(),
			1,
		);
		const previousEndDate = new Date(
			previousPeriod.getFullYear(),
			previousPeriod.getMonth() + 1,
			0,
		);

		const [
			currentRevenueResult,
			currentExpenseResult,
			previousRevenueResult,
			previousExpenseResult,
		] = await Promise.all([
			prisma.transaction.aggregate({
				where: {
					userId,
					type: "income",
					date: { gte: startDate, lte: endDate },
				},
				_sum: { amount: true },
			}),
			prisma.transaction.aggregate({
				where: {
					userId,
					type: "expense",
					date: { gte: startDate, lte: endDate },
				},
				_sum: { amount: true },
			}),
			prisma.transaction.aggregate({
				where: {
					userId,
					type: "income",
					date: { gte: previousStartDate, lte: previousEndDate },
				},
				_sum: { amount: true },
			}),
			prisma.transaction.aggregate({
				where: {
					userId,
					type: "expense",
					date: { gte: previousStartDate, lte: previousEndDate },
				},
				_sum: { amount: true },
			}),
		]);

		const currentRevenue = Number(currentRevenueResult._sum.amount || 0);
		const currentExpense = Number(currentExpenseResult._sum.amount || 0);
		const previousRevenue = Number(previousRevenueResult._sum.amount || 0);
		const previousExpense = Number(previousExpenseResult._sum.amount || 0);

		const profitMargin =
			currentRevenue > 0
				? ((currentRevenue - currentExpense) / currentRevenue) * 100
				: 0;
		const revenueGrowth =
			previousRevenue > 0
				? ((currentRevenue - previousRevenue) / previousRevenue) * 100
				: 0;
		const expenseGrowth =
			previousExpense > 0
				? ((currentExpense - previousExpense) / previousExpense) * 100
				: 0;

		// Simple prediction based on current trend
		const predictedRevenue =
			revenueGrowth > 0
				? currentRevenue * (1 + revenueGrowth / 100)
				: currentRevenue;

		// Health score (0-100)
		const healthScore = Math.min(
			100,
			Math.max(0, profitMargin * 2 + (revenueGrowth > 0 ? 20 : 0)),
		);

		const metrics = {
			monthlyRevenue: currentRevenue,
			monthlyExpenses: currentExpense,
			profitMargin,
			revenueGrowth,
			expenseGrowth,
			predictedRevenue,
			healthScore,
		};

		res.json({
			success: true,
			data: metrics,
		});
	},
);

// @desc    Get expense categories breakdown
// @route   GET /api/insights/categories/expense
// @access  Private
export const getExpenseCategories = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;

		// Validate and parse query parameters
		const queryParams = MetricsQueryParamsSchema.parse(req.query);

		const currentPeriod =
			queryParams.period || new Date().toISOString().slice(0, 7);
		const startDate = new Date(`${currentPeriod}-01`);
		const endDate = new Date(`${currentPeriod}-31`);

		const expenses = await prisma.transaction.groupBy({
			by: ["category"],
			where: {
				userId,
				type: "expense",
				date: { gte: startDate, lte: endDate },
			},
			_sum: { amount: true },
		});

		const totalExpenses = expenses.reduce(
			(sum, expense) => sum + Number(expense._sum.amount || 0),
			0,
		);

		const expenseCategories = expenses
			.filter((expense) => expense.category && expense._sum.amount)
			.map((expense) => ({
				name: expense.category!,
				amount: Number(expense._sum.amount!),
				percentage:
					totalExpenses > 0
						? (Number(expense._sum.amount!) / totalExpenses) * 100
						: 0,
				trend: "stable" as const, // TODO: Calculate trend based on historical data
			}))
			.sort((a, b) => b.amount - a.amount);

		res.json({
			success: true,
			data: expenseCategories,
		});
	},
);

export const insightsController = {
	getInsights,
	getInsight,
	markInsightAsRead,
	deleteInsight,
	getFinancialMetrics,
	getExpenseCategories,
};
