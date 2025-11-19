import type { Prisma } from "@prisma/client";
import { z } from "zod";

// Transaction type schemas
export const TransactionTypeSchema = z.enum(["income", "expense"]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

// Invoice status schemas
export const InvoiceStatusSchema = z.enum([
	"pending",
	"paid",
	"cancelled",
	"overdue",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

// Tax calculation status schemas
export const TaxStatusSchema = z.enum(["pending", "paid", "overdue"]);
export type TaxStatus = z.infer<typeof TaxStatusSchema>;

// AI Insight type schemas
export const AIInsightTypeSchema = z.enum([
	"expense_alert",
	"revenue_prediction",
	"cost_reduction",
	"risk_assessment",
	"growth_recommendation",
]);
export type AIInsightType = z.infer<typeof AIInsightTypeSchema>;

// AI Insight priority schemas
export const AIInsightPrioritySchema = z.enum(["low", "medium", "high"]);
export type AIInsightPriority = z.infer<typeof AIInsightPrioritySchema>;

// Date range schema
export const DateRangeSchema = z.object({
	gte: z.date().optional(),
	lte: z.date().optional(),
	gt: z.date().optional(),
	lt: z.date().optional(),
});
export type DateRange = z.infer<typeof DateRangeSchema>;

// Transaction where input schema
export const TransactionWhereInputSchema = z.object({
	userId: z.string(),
	type: TransactionTypeSchema.optional(),
	category: z.string().optional(),
	date: DateRangeSchema.optional(),
	invoiceId: z.string().optional(),
	amount: z
		.object({
			gte: z.number().optional(),
			lte: z.number().optional(),
			gt: z.number().optional(),
			lt: z.number().optional(),
		})
		.optional(),
});
export type TransactionWhereInput = z.infer<typeof TransactionWhereInputSchema>;

// Invoice where input schema
export const InvoiceWhereInputSchema = z.object({
	userId: z.string(),
	status: InvoiceStatusSchema.optional(),
	issueDate: DateRangeSchema.optional(),
	dueDate: DateRangeSchema.optional(),
	clientName: z.string().optional(),
	clientCnpj: z.string().optional(),
});
export type InvoiceWhereInput = z.infer<typeof InvoiceWhereInputSchema>;

// AI Insight where input schema
export const AIInsightWhereInputSchema = z.object({
	userId: z.string(),
	type: AIInsightTypeSchema.optional(),
	isRead: z.boolean().optional(),
	priority: AIInsightPrioritySchema.optional(),
});
export type AIInsightWhereInput = z.infer<typeof AIInsightWhereInputSchema>;

// Tax calculation where input schema
export const TaxCalculationWhereInputSchema = z.object({
	userId: z.string(),
	period: z.string().optional(), // Format: 'YYYY-MM'
	status: TaxStatusSchema.optional(),
});
export type TaxCalculationWhereInput = z.infer<
	typeof TaxCalculationWhereInputSchema
>;

// Query parameters schemas
export const TransactionQueryParamsSchema = z.object({
	type: TransactionTypeSchema.optional(),
	category: z.string().optional(),
	startDate: z.string().optional(),
	endDate: z.string().optional(),
});
export type TransactionQueryParams = z.infer<
	typeof TransactionQueryParamsSchema
>;

export const InvoiceQueryParamsSchema = z.object({
	status: InvoiceStatusSchema.optional(),
	startDate: z.string().optional(),
	endDate: z.string().optional(),
});
export type InvoiceQueryParams = z.infer<typeof InvoiceQueryParamsSchema>;

export const AIInsightQueryParamsSchema = z.object({
	type: AIInsightTypeSchema.optional(),
	isRead: z
		.string()
		.optional()
		.transform((val) =>
			val === "true" ? true : val === "false" ? false : undefined,
		),
});
export type AIInsightQueryParams = z.infer<typeof AIInsightQueryParamsSchema>;

export const SummaryQueryParamsSchema = z.object({
	startDate: z.string().optional(),
	endDate: z.string().optional(),
});
export type SummaryQueryParams = z.infer<typeof SummaryQueryParamsSchema>;

export const MetricsQueryParamsSchema = z.object({
	period: z.string().optional(), // Format: 'YYYY-MM'
});
export type MetricsQueryParams = z.infer<typeof MetricsQueryParamsSchema>;

// Helper function to build transaction where clause
export const buildTransactionWhereClause = (
	userId: string,
	params: TransactionQueryParams,
): Prisma.TransactionWhereInput => {
	const where: Prisma.TransactionWhereInput = { userId };

	if (params.type) {
		where.type = params.type;
	}

	if (params.category) {
		where.category = params.category;
	}

	if (params.startDate || params.endDate) {
		where.date = {};
		if (params.startDate) {
			where.date.gte = new Date(params.startDate);
		}
		if (params.endDate) {
			where.date.lte = new Date(params.endDate);
		}
	}

	return where;
};

// Helper function to build invoice where clause
export const buildInvoiceWhereClause = (
	userId: string,
	params: InvoiceQueryParams,
): Prisma.InvoiceWhereInput => {
	const where: Prisma.InvoiceWhereInput = { userId };

	if (params.status) {
		where.status = params.status;
	}

	if (params.startDate || params.endDate) {
		where.issueDate = {};
		if (params.startDate) {
			where.issueDate.gte = new Date(params.startDate);
		}
		if (params.endDate) {
			where.issueDate.lte = new Date(params.endDate);
		}
	}

	return where;
};

// Helper function to build AI insight where clause
export const buildAIInsightWhereClause = (
	userId: string,
	params: AIInsightQueryParams,
): Prisma.AIInsightWhereInput => {
	const where: Prisma.AIInsightWhereInput = { userId };

	if (params.type) {
		where.type = params.type;
	}

	if (params.isRead !== undefined) {
		where.isRead = params.isRead;
	}

	return where;
};

// Helper function to build summary where clause
export const buildSummaryWhereClause = (
	userId: string,
	params: SummaryQueryParams,
): Prisma.TransactionWhereInput => {
	const where: Prisma.TransactionWhereInput = { userId };

	if (params.startDate || params.endDate) {
		where.date = {};
		if (params.startDate) {
			where.date.gte = new Date(params.startDate);
		}
		if (params.endDate) {
			where.date.lte = new Date(params.endDate);
		}
	}

	return where;
};

// Mongoose error type (legacy from template - can be removed if not using Mongoose)
export interface MongooseValidationError extends Error {
	errors: Record<
		string,
		{
			message: string;
		}
	>;
	code?: number;
}

// JWT decoded payload type
export interface JwtPayload {
	id: string;
	iat?: number;
	exp?: number;
}
