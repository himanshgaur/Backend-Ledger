const transactionModel = require('../models/transaction.model');
const ledgerModel = require('../models/ledger.model');
const accountModel = require("../models/account.model");
const emailService = require('../services/email.service');
const mongoose = require("mongoose");

/**
 * - Create a new transaction 
 * THE 10-STEP TRANSFER FLOW:
    * 1. Validate request
    * 2. Validate idempotency key
    * 3. Check account status
    * 4. Derive sender balance from ledger
    * 5. Create transaction (PENDING)
    * 6. Create DEBIT ledger entry 
    * 7. Create CREDIT ledger entry
    * 8. Mark transaction as COMPLETED
    * 9. Commit MongoDB session
    * 10. Send email notification
 */

async function createTransaction(req, res) {
   /**
    * 1. Validate request
    */
   const{fromaccount, toaccount, amount, idempotencyKey} = req.body;

   if(!fromaccount || !toaccount || !amount || !idempotencyKey){
      return res.status(400).json({
         message:"All field are required"
      })
   }

   const fromUserAccount = await accountModel.findOne({
      _id: fromaccount,
   })

   const toUserAccount = await accountModel.findOne({
      _id: toaccount,
   })

   if(!fromUserAccount || !toUserAccount){
      return res.status(400).json({
         message: "Invalid"
      })
   }

   /**
    * 2. Validate idempotency key
    */

   const isTransactionAlreadyExists = await transactionModel.findOne({
      idempotencyKey: idempotencyKey,

   })
   if(isTransactionAlreadyExists){
      if(isTransactionAlreadyExists.status === "COMPLETED"){
         return res.status(200).json({
            message: "Transaction already processed",
            transaction: isTransactionAlreadyExists
         })
      }
      if(isTransactionAlreadyExists.status === "PENDING"){
         return res.status(200).json({
            message:"Transaction is still processing", 
         })
      }
      if(isTransactionAlreadyExists.status === "FAILED"){
         return res.status(500).json({
            message: "Transaction processing failed, please entry"
         })
      }
      if(isTransactionAlreadyExists.status === "REVERSED"){
         return res.status(500).json({
            message: "Transaction was reversed, please entry"
         })
      }

   }


   /**
    * 3. Check account status
    */

   if(fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE"){
      return res.status(400).json({
         message: "Both fromAccount and toAccount must be ACTIVE to process transaction"
      })
   }

   /**
    * 4. Derive sender balance from ledger 
    */
   const balance = await fromUserAccount.getBalance()

   if(balance< amount){
      return res.status(400).json({
         message: `Insufficient balance, Current balance is ${balance}, Requested amount is ${amount}`
      })
   }

   let transaction;
   try{
   /**
    * 5. Create Transaction (PENDING)
    */
   const session = await mongoose.startSession()
   session.startTransaction()

   transaction = await transactionModel.create([{
      fromaccount,
      toaccount,
      amount,
      idempotencyKey,
      status: "PENDING" 
   }],{session})[ 0 ]

   const debitLedgerEntry = await ledgerModel.create([{
      account: fromaccount,
      amount:amount,
      transaction: transaction._id,
      type:"DEBIT"

   }], {session})

   await (() => {
      return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
 
   })(); 


   const creditLedgerEntry = await ledgerModel.create([{
      account: toaccount,
      amount: amount,
      transaction: transaction._id,
      type:"CREDIT"

   }],{session})


   transaction.status = "COMPLETED";
   await transaction.save({ session });

   await session.commitTransaction()
   session.endSession()
   } catch (error){
      return res.status(400).json({
         message:"Transaction is Pending"
      })
   }

   /**
    * 10. Send email notification
    */

   await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toUserAccount)

   return res.status(201).json({
      message: "Transaction completed successfully",
      transaction: transaction
   })

}

async function createInitialFundsTransaction(req, res) {
   const {toaccount, amount, idempotencyKey} = req.body;

   if(!toaccount || !amount || !idempotencyKey){
      return res.status(400).json({
         message: "toaccount, amount and idempotencyKey are required"
      })
   }

   const toUserAccount = await accountModel.findOne({
      _id: toaccount,

   })

   if(!toUserAccount){
      return res.status(400).json({
         message:"Invalid toAccount"
      })
   }

   const fromUserAccount = await accountModel.findOne({
      
      user: req.user._id
   })
   if(!fromUserAccount){
      return res.status(400).json({
         message:"System user account not found"
      })
   }

   const session = await mongoose.startSession()
   session.startTransaction()

   const transaction = new transactionModel({
      fromaccount: fromUserAccount._id,
      toaccount,
      amount,
      idempotencyKey,
      status: "PENDING"

   })

   const debitLedgerEntry = await ledgerModel.create([{
      account: fromUserAccount._id,
      amount: amount,
      transaction: transaction._id,
      type:"DEBIT"
   }],{session})

   const creditLedgerEntry = await ledgerModel.create([{
      account: toaccount,
      amount: amount,
      transaction: transaction._id,
      type: "CREDIT"
   }],{session})

   transaction.status  = "COMPLETED"
   await transaction.save({session})

   await session.commitTransaction()
   session.endSession()

   return res.status(201).json({
      message: "Initial fund transaction completed successfully",
      transaction: transaction
   })


   
}
module.exports = {
    createTransaction,
    createInitialFundsTransaction
}