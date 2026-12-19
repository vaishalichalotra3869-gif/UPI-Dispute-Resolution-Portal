const mongoose = require("mongoose");

const disputeSchema = new mongoose.Schema(
{
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    transactionId: {
        type: String,
        required: true,
        trim: true,
    },

    amount: {
        type: Number,
        required: true,
        min: 0.01,
    },

    reason: {
        type: String,
        required: true,
       
enum: [
    "failed_transaction",
    "pending_transaction",
    "wrong_transfer",
    "fraud",
    "money_debited",
    "duplicate_transaction",
    "other",
],

    },

    description: {
        type: String,
        trim: true,
        maxlength: 500,
    },

    status: {
        type: String,
        enum: ["pending", "under_review", "resolved", "rejected"],
        default: "pending",
    },
},
{ timestamps: true }
);

disputeSchema.index(
    { user: 1, transactionId: 1 },
    { unique: true }
);

module.exports = mongoose.model("Dispute", disputeSchema);