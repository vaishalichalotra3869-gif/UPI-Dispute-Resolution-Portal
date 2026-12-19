
const validateDispute = (req, res, next) => {
  const {
    transactionId,
    amount,
    reason,
    description,
  } = req.body || {};

  // 1. Validate required fields
  if (
    typeof transactionId !== "string" ||
    !transactionId.trim() ||
    amount === undefined ||
    amount === null ||
    amount === "" ||
    !reason
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Transaction ID, amount, and reason are required",
    });
  }

  // 2. Validate amount
 if (
  typeof amount !== "number" &&
  typeof amount !== "string"
) {
  return res.status(400).json({
    success: false,
    message: "Amount must be a valid number greater than zero",
  });
}

const numericAmount = Number(amount);

if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: "Amount must be a valid number greater than zero",
    });
  }

  // 3. Validate reason
  const allowedReasons = [
    "failed_transaction",
    "pending_transaction",
    "wrong_transfer",
    "fraud",
    "money_debited",
    "duplicate_transaction",
    "other",
  ];

  if (
    typeof reason !== "string" ||
    !allowedReasons.includes(reason)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid dispute reason",
    });
  }

  // 4. Validate description
  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Description must be text",
    });
  }

  if (
    typeof description === "string" &&
    description.length > 500
  ) {
    return res.status(400).json({
      success: false,
      message: "Description cannot exceed 500 characters",
    });
  }

  // All validations passed
  next();
};

module.exports = validateDispute;
