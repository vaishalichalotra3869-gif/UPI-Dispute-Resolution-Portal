
const Dispute = require("../models/Dispute");

jest.mock("../models/Dispute");

const {
  createDisputeService,
  getMyDisputesService,
  getAllDisputesService,
  updateDisputeStatusService,
  getDisputeStatsService,
} = require("../services/disputeService");

describe("Dispute Service Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // TEST 1: Create dispute successfully
  test("Should create dispute successfully", async () => {
    Dispute.findOne.mockResolvedValue(null);

    const mockDispute = {
      transactionId: "UPI-TEST-1001",
      amount: 500,
      reason: "failed_transaction",
    };

    Dispute.create.mockResolvedValue(mockDispute);

    const result = await createDisputeService({
      user: "user123",
      transactionId: " UPI-TEST-1001 ",
      amount: "500",
      reason: "failed_transaction",
      description: " Transaction failed ",
    });

    expect(result).toEqual(mockDispute);

    expect(Dispute.create).toHaveBeenCalledWith({
      user: "user123",
      transactionId: "UPI-TEST-1001",
      amount: 500,
      reason: "failed_transaction",
      description: "Transaction failed",
    });
  });

  // TEST 2: Duplicate dispute
  test("Should reject duplicate transaction ID", async () => {
    Dispute.findOne.mockResolvedValue({
      transactionId: "UPI-TEST-1001",
    });

    await expect(
      createDisputeService({
        user: "user123",
        transactionId: "UPI-TEST-1001",
        amount: 500,
        reason: "failed_transaction",
      })
    ).rejects.toMatchObject({
      statusCode: 409,
    });

    expect(Dispute.create).not.toHaveBeenCalled();
  });

  // TEST 3: MongoDB duplicate key error
  test("Should handle MongoDB duplicate key error", async () => {
    Dispute.findOne.mockResolvedValue(null);

    const error = new Error("Duplicate key");
    error.code = 11000;

    Dispute.create.mockRejectedValue(error);

    await expect(
      createDisputeService({
        user: "user123",
        transactionId: "UPI-TEST-1001",
        amount: 500,
        reason: "failed_transaction",
      })
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  // TEST 4: Other database error
  test("Should throw other database errors", async () => {
    Dispute.findOne.mockResolvedValue(null);

    const error = new Error("Database failure");
    Dispute.create.mockRejectedValue(error);

    await expect(
      createDisputeService({
        user: "user123",
        transactionId: "UPI-TEST-1002",
        amount: 500,
        reason: "failed_transaction",
      })
    ).rejects.toThrow("Database failure");
  });

  // TEST 5: Get disputes belonging to a user
  test("Should get disputes for a specific user", async () => {
    const mockDisputes = [
      { transactionId: "UPI-TEST-1001" },
      { transactionId: "UPI-TEST-1002" },
    ];

    const sortMock = jest.fn().mockResolvedValue(mockDisputes);

    Dispute.find.mockReturnValue({
      sort: sortMock,
    });

    const result = await getMyDisputesService("user123");

    expect(result).toEqual(mockDisputes);
    expect(Dispute.find).toHaveBeenCalledWith({
      user: "user123",
    });
    expect(sortMock).toHaveBeenCalledWith({
      createdAt: -1,
    });
  });

  // TEST 6: Get all disputes with pagination
  test("Should get all disputes with pagination", async () => {
    const mockDisputes = [
      { transactionId: "UPI-TEST-1001" },
      { transactionId: "UPI-TEST-1002" },
    ];

    const limitMock = jest.fn().mockResolvedValue(mockDisputes);
    const skipMock = jest.fn().mockReturnValue({
      limit: limitMock,
    });
    const sortMock = jest.fn().mockReturnValue({
      skip: skipMock,
    });

    Dispute.find.mockReturnValue({
      sort: sortMock,
    });

    Dispute.countDocuments.mockResolvedValue(10);

    const result = await getAllDisputesService(
      1, 5, undefined, undefined, "createdAt", "desc"
    );

    expect(result.disputes).toEqual(mockDisputes);
    expect(result.totalDisputes).toBe(10);
    expect(result.currentPage).toBe(1);
    expect(result.totalPages).toBe(2);

    expect(skipMock).toHaveBeenCalledWith(0);
    expect(limitMock).toHaveBeenCalledWith(5);
  });

  // TEST 7: Status, search and date filters
  test("Should apply filters when fetching disputes", async () => {
    const limitMock = jest.fn().mockResolvedValue([]);
    const skipMock = jest.fn().mockReturnValue({
      limit: limitMock,
    });
    const sortMock = jest.fn().mockReturnValue({
      skip: skipMock,
    });

    Dispute.find.mockReturnValue({
      sort: sortMock,
    });

    Dispute.countDocuments.mockResolvedValue(0);

    await getAllDisputesService(
      1,
      5,
      "pending",
      "UPI-TEST",
      "createdAt",
      "asc",
      "2026-12-01",
      "2026-12-19"
    );

    expect(Dispute.find).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "pending",
        transactionId: {
          $regex: "UPI-TEST",
          $options: "i",
        },
        createdAt: expect.objectContaining({
          $gte: expect.any(Date),
          $lte: expect.any(Date),
        }),
      })
    );

    expect(sortMock).toHaveBeenCalledWith({
      createdAt: 1,
    });
  });

  // TEST 8: Update dispute status
  test("Should update dispute status successfully", async () => {
    const mockDispute = {
      _id: "dispute123",
      status: "resolved",
    };

    Dispute.findByIdAndUpdate.mockResolvedValue(mockDispute);

    const result = await updateDisputeStatusService(
      "dispute123",
      "resolved"
    );

    expect(result).toEqual(mockDispute);

    expect(Dispute.findByIdAndUpdate).toHaveBeenCalledWith(
      "dispute123",
      { status: "resolved" },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );
  });

  // TEST 9: Dispute not found
  test("Should return null when dispute is not found", async () => {
    Dispute.findByIdAndUpdate.mockResolvedValue(null);

    const result = await updateDisputeStatusService(
      "invalid123",
      "resolved"
    );

    expect(result).toBeNull();
  });

  // TEST 10: Get dispute statistics
  test("Should calculate dispute statistics", async () => {
    Dispute.countDocuments
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1);

    Dispute.aggregate.mockResolvedValue([
      { totalAmount: 5000 },
    ]);

    const result = await getDisputeStatsService();

    expect(result).toEqual({
      totalDisputes: 10,
      pendingDisputes: 3,
      underReviewDisputes: 2,
      resolvedDisputes: 4,
      rejectedDisputes: 1,
      totalDisputedAmount: 5000,
    });

    expect(Dispute.aggregate).toHaveBeenCalled();
  });

  // TEST 11: Statistics when no disputes exist
  test("Should return zero amount when no amount aggregation exists", async () => {
    Dispute.countDocuments.mockResolvedValue(0);
    Dispute.aggregate.mockResolvedValue([]);

    const result = await getDisputeStatsService();

    expect(result.totalDisputes).toBe(0);
    expect(result.totalDisputedAmount).toBe(0);
  });
});
