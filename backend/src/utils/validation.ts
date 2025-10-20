import { z } from "zod";

export const loginSchema = z.object({
	email: z.string().email("Please provide a valid email"),
	password: z.string().min(6, "Password must be at least 6 characters long"),
});

export const registerSchema = z.object({
	name: z
		.string()
		.min(3, "Name must be at least 3 characters long")
		.max(100, "Name cannot exceed 100 characters"),
	email: z.string().email("Please provide a valid email"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters long")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
			"Password must contain at least one lowercase letter, one uppercase letter, and one number",
		),
	phone: z.string().optional(),
	cnpj: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
	email: z.string().email("Please provide a valid email"),
});

export const resetPasswordSchema = z.object({
	token: z.string().min(1, "Reset token is required"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters long")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
			"Password must contain at least one lowercase letter, one uppercase letter, and one number",
		),
});

export const createTransactionSchema = z.object({
	type: z.enum(["income", "expense"], {
		message: "Type must be either income or expense",
	}),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	category: z.string().optional(),
	description: z.string().optional(),
	date: z.coerce.date({
		message: "Date must be a valid date",
	}),
	paymentMethod: z.string().optional(),
	invoiceId: z.string().optional(),
});

export const updateTransactionSchema = z.object({
	type: z
		.enum(["income", "expense"], {
			message: "Type must be either income or expense",
		})
		.optional(),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99")
		.optional(),
	category: z.string().optional(),
	description: z.string().optional(),
	date: z.coerce
		.date({
			message: "Date must be a valid date",
		})
		.optional(),
	paymentMethod: z.string().optional(),
});

export const createInvoiceSchema = z.object({
	number: z.string().min(1, "Invoice number is required"),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99"),
	clientName: z.string().optional(),
	clientCnpj: z.string().optional(),
	issueDate: z.coerce.date({
		message: "Issue date must be a valid date",
	}),
	dueDate: z.coerce
		.date({
			message: "Due date must be a valid date",
		})
		.optional(),
});

export const updateInvoiceSchema = z.object({
	number: z.string().optional(),
	amount: z
		.number()
		.positive("Amount must be a positive number")
		.max(999999.99, "Amount cannot exceed 999999.99")
		.optional(),
	status: z
		.enum(["pending", "paid", "cancelled", "overdue"], {
			message: "Status must be one of: pending, paid, cancelled, overdue",
		})
		.optional(),
	clientName: z.string().optional(),
	clientCnpj: z.string().optional(),
	issueDate: z.coerce
		.date({
			message: "Issue date must be a valid date",
		})
		.optional(),
	dueDate: z.coerce
		.date({
			message: "Due date must be a valid date",
		})
		.optional(),
});
