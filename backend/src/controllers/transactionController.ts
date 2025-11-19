import { PrismaClient } from "@prisma/client";
import type { Response } from "express";
import type { AuthRequest } from "@/middleware/auth";
import { asyncHandler } from "@/middleware/errorHandler";
import {
	buildSummaryWhereClause,
	buildTransactionWhereClause,
	SummaryQueryParamsSchema,
	TransactionQueryParamsSchema,
} from "@/types/prisma.types";

const prisma = new PrismaClient();

// @desc    Get all transactions for a user
// @route   GET /api/transactions
// @access  Private
export const getTransactions = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate and parse query parameters
		const queryParams = TransactionQueryParamsSchema.parse(req.query);

		// Build type-safe where clause
		const where = buildTransactionWhereClause(userId, queryParams);

		const transactions = await prisma.transaction.findMany({
			where,
			orderBy: { date: "desc" },
		});

		// Convert Decimal amounts to numbers for JSON serialization
		const formattedTransactions = transactions.map(transaction => ({
			...transaction,
			amount: Number(transaction.amount),
		}));

		res.json({
			success: true,
			data: formattedTransactions,
		});
	},
);

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
export const getTransaction = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		const transaction = await prisma.transaction.findFirst({
			where: { id, userId },
		});

		if (!transaction) {
			return res.status(404).json({
				success: false,
				error: "Transaction not found",
			});
		}

		// Convert Decimal amount to number for JSON serialization
		const formattedTransaction = {
			...transaction,
			amount: Number(transaction.amount),
		};

		res.json({
			success: true,
			data: formattedTransaction,
		});
	},
);

// @desc    Create new transaction
// @route   POST /api/transactions
// @access  Private
export const createTransaction = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		const transactionData = req.body;

		const transaction = await prisma.transaction.create({
			data: {
				...transactionData,
				userId,
				date: new Date(transactionData.date),
				amount: parseFloat(transactionData.amount),
			},
		});

		// Convert Decimal amount to number for JSON serialization
		const formattedTransaction = {
			...transaction,
			amount: Number(transaction.amount),
		};

		res.status(201).json({
			success: true,
			data: formattedTransaction,
		});
	},
);

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
export const updateTransaction = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;
		const updateData = req.body;

		// Check if transaction exists and belongs to user
		const existingTransaction = await prisma.transaction.findFirst({
			where: { id, userId },
		});

		if (!existingTransaction) {
			return res.status(404).json({
				success: false,
				error: "Transaction not found",
			});
		}

		const transaction = await prisma.transaction.update({
			where: { id },
			data: {
				...updateData,
				...(updateData.date && { date: new Date(updateData.date) }),
				...(updateData.amount && { amount: parseFloat(updateData.amount) }),
			},
		});

		// Convert Decimal amount to number for JSON serialization
		const formattedTransaction = {
			...transaction,
			amount: Number(transaction.amount),
		};

		res.json({
			success: true,
			data: formattedTransaction,
		});
	},
);

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
export const deleteTransaction = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const { id } = req.params;
		const userId = req.user?.id;

		// Check if transaction exists and belongs to user
		const existingTransaction = await prisma.transaction.findFirst({
			where: { id, userId },
		});

		if (!existingTransaction) {
			return res.status(404).json({
				success: false,
				error: "Transaction not found",
			});
		}

		await prisma.transaction.delete({
			where: { id },
		});

		res.json({
			success: true,
			message: "Transaction deleted successfully",
		});
	},
);

// @desc    Get transaction summary
// @route   GET /api/transactions/summary/overview
// @access  Private
export const getTransactionSummary = asyncHandler(
	async (req: AuthRequest, res: Response) => {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ error: "User not authenticated" });
		}

		// Validate and parse query parameters
		const queryParams = SummaryQueryParamsSchema.parse(req.query);

		// Build type-safe where clause
		const where = buildSummaryWhereClause(userId, queryParams);

		const [incomeResult, expenseResult, countResult] = await Promise.all([
			prisma.transaction.aggregate({
				where: { ...where, type: "income" },
				_sum: { amount: true },
			}),
			prisma.transaction.aggregate({
				where: { ...where, type: "expense" },
				_sum: { amount: true },
			}),
			prisma.transaction.count({ where }),
		]);

		const totalIncome = Number(incomeResult._sum.amount || 0);
		const totalExpense = Number(expenseResult._sum.amount || 0);
		const balance = totalIncome - totalExpense;

		res.json({
			success: true,
			data: {
				totalIncome,
				totalExpense,
				balance,
				transactionCount: countResult,
			},
		});
	},
);

export const transactionController = {
	getTransactions,
	getTransaction,
	createTransaction,
	updateTransaction,
	deleteTransaction,
	getTransactionSummary,
};
