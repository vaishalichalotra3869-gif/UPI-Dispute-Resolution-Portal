
const Dispute = require("../models/Dispute");

// Create a new dispute
const createDisputeService = async ({
  user,
  transactionId,
  amount,
  reason,
  description,
}) => {
  // Normalize the transaction ID
  const normalizedTransactionId = transactionId.trim();

  // Check for an existing dispute
  const existingDispute = await Dispute.findOne({
    user: user,
    transactionId: normalizedTransactionId,
  });

  if (existingDispute) {
    const error = new Error(
      "You have already submitted a dispute for this transaction ID"
    );

    error.statusCode = 409;
    throw error;
  }

  // Create the dispute
  let dispute;

  try {
    dispute = await Dispute.create({
      user: user,
      transactionId: normalizedTransactionId,
      amount: Number(amount),
      reason: reason,
      description:
        typeof description === "string"
          ? description.trim()
          : undefined,
    });
  } catch (error) {
    // Handle MongoDB duplicate-key error
    if (error.code === 11000) {
      const duplicateError = new Error(
        "You have already submitted a dispute for this transaction ID"
      );

      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }

  return dispute;
};

// Get disputes belonging to a specific user
const getMyDisputesService = async (userId) => {
  const disputes = await Dispute.find({
    user: userId,
  }).sort({ createdAt: -1 });

  return disputes;
};

// Get all disputes with pagination, filtering, search, and sorting
const getAllDisputesService = async (
  page,
  limit,
  status,
  search,
  sortBy,
  sortOrder,
  startDate,
  endDate
) => {
  const filter = {};

  // 1. Status filter
  if (status) {
    filter.status = status;
  }

  // 2. Transaction ID search
  if (search) {
    filter.transactionId = {
      $regex: search,
      $options: "i",
    };
  }

  // 3. Date-range filtering
  if (startDate || endDate) {
    filter.createdAt = {};

    if (startDate) {
      filter.createdAt.$gte = new Date(startDate);
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);

      filter.createdAt.$lte = end;
    }
  }

  // 4. Pagination
  const skip = (page - 1) * limit;

  // 5. Sorting
  const sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };

  // 6. Fetch disputes
  const disputes = await Dispute.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit);

  // 7. Count matching disputes
  const totalDisputes = await Dispute.countDocuments(filter);

  return {
    disputes,
    totalDisputes,
    currentPage: page,
    totalPages: Math.ceil(totalDisputes / limit),
  };
};

// Update dispute status (admin only)
const updateDisputeStatusService = async (id, status) => {
  const dispute = await Dispute.findByIdAndUpdate(
    id,
    { status },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  return dispute;
};

// Get admin dashboard statistics
const getDisputeStatsService = async () => {
  const totalDisputes = await Dispute.countDocuments();

  const pendingDisputes = await Dispute.countDocuments({
    status: "pending",
  });

  const underReviewDisputes = await Dispute.countDocuments({
    status: "under_review",
  });

  const resolvedDisputes = await Dispute.countDocuments({
    status: "resolved",
  });

  const rejectedDisputes = await Dispute.countDocuments({
    status: "rejected",
  });

  const amountResult = await Dispute.aggregate([
    {
      $group: {
        _id: null,
        totalAmount: {
          $sum: "$amount",
        },
      },
    },
  ]);

  const totalDisputedAmount =
    amountResult.length > 0 ? amountResult[0].totalAmount : 0;

  return {
    totalDisputes,
    pendingDisputes,
    underReviewDisputes,
    resolvedDisputes,
    rejectedDisputes,
    totalDisputedAmount,
  };
};

module.exports = {
  createDisputeService,
  getMyDisputesService,
  getAllDisputesService,
  updateDisputeStatusService,
 getDisputeStatsService,
};
