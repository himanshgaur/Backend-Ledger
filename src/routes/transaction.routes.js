const { Router } = require('express');
const { authMiddleware , authSystemMiddleware} = require('../middleware/auth.middleware');
const transactionController = require('../controller/transaction.controller');

const transactionRoutes = Router();

/**
 * POST /api/transaction
 * Create initial funds transaction from system user
 */
transactionRoutes.post(
    "/",
    authMiddleware,
    transactionController.createTransaction
);

transactionRoutes.post("/system/initial-funds", authSystemMiddleware, transactionController.createInitialFundsTransaction)

module.exports = transactionRoutes;