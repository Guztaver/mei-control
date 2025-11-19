import { Router } from "express";
import { transactionController } from "@/controllers/transactionController";
import { authenticate } from "@/middleware/auth";
import { validateRequest } from "@/middleware/validation";
import {
	createTransactionSchema,
	updateTransactionSchema,
} from "@/utils/validation";

const router: ReturnType<typeof Router> = Router();

// All transaction routes require authentication
router.use(authenticate);

// @route   GET /api/transactions
// @desc    Get all transactions for a user
// @access  Private
router.get("/", transactionController.getTransactions);

// @route   GET /api/transactions/:id
// @desc    Get single transaction
// @access  Private
router.get("/:id", transactionController.getTransaction);

// @route   POST /api/transactions
// @desc    Create new transaction
// @access  Private
router.post(
	"/",
	validateRequest(createTransactionSchema),
	transactionController.createTransaction,
);

// @route   PUT /api/transactions/:id
// @desc    Update transaction
// @access  Private
router.put(
	"/:id",
	validateRequest(updateTransactionSchema),
	transactionController.updateTransaction,
);

// @route   DELETE /api/transactions/:id
// @desc    Delete transaction
// @access  Private
router.delete("/:id", transactionController.deleteTransaction);

// @route   GET /api/transactions/summary
// @desc    Get transaction summary
// @access  Private
router.get("/summary/overview", transactionController.getTransactionSummary);

export { router as transactionRoutes };
