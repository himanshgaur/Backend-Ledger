const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const accountController = require('../controller/account.controller');

const router  =  express.Router();


/**
 * - POST /api/account/create
 * - Create a new account for the user
 * - Protected Route
 */

router.post("/", authMiddleware.authMiddleware, accountController.createAccountController);

/**
 * GET /api/accounts
 * GET all accounts of the logged-in user
 * protected route
 */

router.get("/",authMiddleware.authMiddleware, accountController.getUserAccountsController);

/**
 * GET /api/accounts/balance/:accountID
 * 
 */

router.get("/balance/:accountId", authMiddleware.authMiddleware, accountController.getAccountBalanceController);

module.exports = router;