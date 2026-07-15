const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    fromaccount:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"account",
        required:[true,"From Account is required"],
        index:true
    },
    toaccount:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"account",
        required:[true,"To Account is required"],
        index:true
    },
    status:{
        type:String,
        enum:{
            values:["PENDING","COMPLETED","FAILED","REVERSED"],
            message:"Status is either PENDING, COMPLETED, FAILED or REVERSED",
        },
        default:"PENDING"
    },
    amount:{
        type:Number,
        required:[true,"Amount is required"],
        min:[1,"Amount must be greater than 0"]
    },
    idempotencyKey:{
        type:String,
        required:[true,"Idempotency Key is required"],
        index:true,
        unique:true
    }
}, {
    timestamps:true
});

const transactionModel = mongoose.model("transaction",transactionSchema)

module.exports = transactionModel;