
const {
  createDisputeService,
  getMyDisputesService,
  getAllDisputesService,
  updateDisputeStatusService,
   getDisputeStatsService,
} = require("../services/disputeService");

// Validate YYYY-MM-DD date format
const isValidDate = (date) => {
  if (typeof date !== "string") {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
};

// Create a new dispute
const createDispute = async (req, res, next) => {
  try {
    const dispute = await createDisputeService({
     user: req.user.userId,
      transactionId: req.body.transactionId,
      amount: req.body.amount,
      reason: req.body.reason,
      description: req.body.description,
    });

    return res.status(201).json({
      success: true,
      message: "Dispute created successfully",
      dispute,
    });
  } catch (error) {
    return next(error);
  }
};

// Get disputes belonging to the logged-in user
const getMyDisputes = async (req, res, next) => {
  try {
    const disputes = await getMyDisputesService(req.user.userId);

    return res.status(200).json({
      success: true,
      count: disputes.length,
      disputes,
    });
  } catch (error) {
    return next(error);
  }
};

// Get all disputes with pagination, filtering, search,
// sorting, and date-range filtering
const getAllDisputes = async (req, res, next) => {
  try {
    // 1. Pagination parameters
    const parsedPage = Number.parseInt(req.query.page, 10);
    const parsedLimit = Number.parseInt(req.query.limit, 10);

    const page =
      Number.isInteger(parsedPage) && parsedPage > 0
        ? parsedPage
        : 1;

    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : 5;

    // 2. Validate dispute status
    const allowedStatuses = [
      "pending",
      "under_review",
      "resolved",
      "rejected",
    ];

    const status = req.query.status;

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid dispute status",
      });
    }

    // 3. Transaction ID search
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    // 4. Sorting parameters
    const allowedSortFields = [
      "createdAt",
      "amount",
      "status",
    ];

    const sortBy = req.query.sortBy || "createdAt";
    const sortOrder = req.query.sortOrder || "desc";

    if (
      typeof sortBy !== "string" ||
      !allowedSortFields.includes(sortBy)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort field",
      });
    }

    if (
      typeof sortOrder !== "string" ||
      !["asc", "desc"].includes(sortOrder)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort order",
      });
    }

    // 5. Date-range parameters
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    // Validate start date
    if (
      startDate !== undefined &&
      !isValidDate(startDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid start date. Use YYYY-MM-DD format",
      });
    }

    // Validate end date
    if (
      endDate !== undefined &&
      !isValidDate(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid end date. Use YYYY-MM-DD format",
      });
    }

    // Validate date range
    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date",
      });
    }

    // 6. Call service layer
    const result = await getAllDisputesService(
      page,
      limit,
      status,
      search,
      sortBy,
      sortOrder,
      startDate,
      endDate
    );

    // 7. Send response
    return res.status(200).json({
      success: true,
      count: result.disputes.length,
      totalDisputes: result.totalDisputes,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      disputes: result.disputes,
    });
  } catch (error) {
    return next(error);
  }
};

// Update dispute status (admin only)
const updateDisputeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "under_review",
      "resolved",
      "rejected",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid dispute status",
      });
    }

    const dispute = await updateDisputeStatusService(
      req.params.id,
      status
    );

    if (!dispute) {
      return res.status(404).json({
        success: false,
        message: "Dispute not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Dispute status updated successfully",
      dispute,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid dispute ID",
      });
    }

    return next(error);
  }
};

// Get admin dashboard statistics
const getDisputeStats = async (req, res, next) => {
  try {
    const stats = await getDisputeStatsService();

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// Export controllers
module.exports = {
  createDispute,
  getMyDisputes,
  getAllDisputes,
  updateDisputeStatus,
  getDisputeStats,
};