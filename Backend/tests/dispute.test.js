
const request = require("supertest");

// Mock JWT
jest.mock("jsonwebtoken", () => ({
  verify: jest.fn(),
}));

// Mock Dispute Service
jest.mock("../services/disputeService", () => ({
  createDisputeService: jest.fn(),
  getMyDisputesService: jest.fn(),
  getAllDisputesService: jest.fn(),
  updateDisputeStatusService: jest.fn(),
  getDisputeStatsService: jest.fn(),
}));

const app = require("../app");
const jwt = require("jsonwebtoken");

const {
  createDisputeService,
  getMyDisputesService,
  getAllDisputesService,
  updateDisputeStatusService,
  getDisputeStatsService,
} = require("../services/disputeService");

describe("Dispute API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default authentication role
    jwt.verify.mockReturnValue({
      userId: "user123",
      role: "user",
    });
  });

  // ==========================================
  // CREATE DISPUTE API TESTS
  // ==========================================

  // TEST 1: Successful dispute creation
  test("Should create dispute successfully", async () => {
    createDisputeService.mockResolvedValue({
      _id: "dispute123",
      transactionId: "UPI-TEST-1001",
      amount: 500,
      reason: "failed_transaction",
      description: "Money deducted but transaction failed",
      status: "pending",
    });

    const response = await request(app)
      .post("/api/disputes")
      .set("Authorization", "Bearer mock-token")
      .send({
        transactionId: "UPI-TEST-1001",
        amount: 500,
        reason: "failed_transaction",
        description: "Money deducted but transaction failed",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "Dispute created successfully"
    );

    expect(response.body.dispute.transactionId).toBe(
      "UPI-TEST-1001"
    );

    expect(createDisputeService).toHaveBeenCalledWith({
      user: "user123",
      transactionId: "UPI-TEST-1001",
      amount: 500,
      reason: "failed_transaction",
      description: "Money deducted but transaction failed",
    });
  });

  // TEST 2: Missing authentication
  test("Should reject dispute creation without token", async () => {
    const response = await request(app)
      .post("/api/disputes")
      .send({
        transactionId: "UPI-TEST-1002",
        amount: 500,
        reason: "failed_transaction",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);

    expect(createDisputeService).not.toHaveBeenCalled();
  });

  // TEST 3: Missing required fields
  test("Should reject dispute when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/disputes")
      .set("Authorization", "Bearer mock-token")
      .send({
        amount: 500,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Transaction ID, amount, and reason are required"
    );
  });

  // TEST 4: Invalid amount
  test("Should reject dispute with invalid amount", async () => {
    const response = await request(app)
      .post("/api/disputes")
      .set("Authorization", "Bearer mock-token")
      .send({
        transactionId: "UPI-TEST-1003",
        amount: -500,
        reason: "failed_transaction",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Amount must be a valid number greater than zero"
    );
  });

  // TEST 5: Invalid dispute reason
  test("Should reject dispute with invalid reason", async () => {
    const response = await request(app)
      .post("/api/disputes")
      .set("Authorization", "Bearer mock-token")
      .send({
        transactionId: "UPI-TEST-1004",
        amount: 500,
        reason: "invalid_reason",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid dispute reason"
    );
  });

  // TEST 6: Duplicate transaction ID
  test("Should reject duplicate transaction ID", async () => {
    const error = new Error(
      "You have already submitted a dispute for this transaction ID"
    );

    error.statusCode = 409;

    createDisputeService.mockRejectedValue(error);

    const response = await request(app)
      .post("/api/disputes")
      .set("Authorization", "Bearer mock-token")
      .send({
        transactionId: "UPI-TEST-1001",
        amount: 500,
        reason: "failed_transaction",
      });

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "You have already submitted a dispute for this transaction ID"
    );
  });

  // ==========================================
  // GET MY DISPUTES API TESTS
  // ==========================================

  // TEST 7: Successfully get logged-in user's disputes
  test("Should get my disputes successfully", async () => {
    getMyDisputesService.mockResolvedValue([
      {
        _id: "dispute123",
        transactionId: "UPI-TEST-1001",
        amount: 500,
        reason: "failed_transaction",
        status: "pending",
      },
      {
        _id: "dispute456",
        transactionId: "UPI-TEST-1002",
        amount: 1000,
        reason: "wrong_transfer",
        status: "resolved",
      },
    ]);

    const response = await request(app)
      .get("/api/disputes/my")
      .set("Authorization", "Bearer mock-token");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(2);
    expect(response.body.disputes).toHaveLength(2);

    expect(getMyDisputesService).toHaveBeenCalledWith("user123");
  });

  // TEST 8: No disputes found
  test("Should return empty array when user has no disputes", async () => {
    getMyDisputesService.mockResolvedValue([]);

    const response = await request(app)
      .get("/api/disputes/my")
      .set("Authorization", "Bearer mock-token");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(0);
    expect(response.body.disputes).toEqual([]);
  });

  // TEST 9: Missing authentication
  test("Should reject get my disputes without token", async () => {
    const response = await request(app)
      .get("/api/disputes/my");

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);

    expect(getMyDisputesService).not.toHaveBeenCalled();
  });

  // TEST 10: Service/database error
  test("Should handle error while fetching my disputes", async () => {
    getMyDisputesService.mockRejectedValue(
      new Error("Database failure")
    );

    const response = await request(app)
      .get("/api/disputes/my")
      .set("Authorization", "Bearer mock-token");

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal server error");
  });

  // ==========================================
  // ADMIN - GET ALL DISPUTES API TESTS
  // ==========================================

  // TEST 11: Admin can get all disputes
  test("Should allow admin to get all disputes", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    getAllDisputesService.mockResolvedValue({
      disputes: [
        {
          _id: "dispute123",
          transactionId: "UPI-TEST-1001",
          amount: 500,
          status: "pending",
        },
      ],
      totalDisputes: 1,
      currentPage: 1,
      totalPages: 1,
    });

    const response = await request(app)
      .get("/api/disputes/all")
      .set("Authorization", "Bearer admin-token");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.totalDisputes).toBe(1);

    expect(getAllDisputesService).toHaveBeenCalled();
  });

  // TEST 12: Normal user cannot access admin API
  test("Should reject normal user from getting all disputes", async () => {
    const response = await request(app)
      .get("/api/disputes/all")
      .set("Authorization", "Bearer user-token");

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);

    expect(getAllDisputesService).not.toHaveBeenCalled();
  });

  // TEST 13: Missing authentication
  test("Should reject get all disputes without token", async () => {
    const response = await request(app)
      .get("/api/disputes/all");

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);

    expect(getAllDisputesService).not.toHaveBeenCalled();
  });

  // TEST 14: Invalid dispute status
  test("Should reject invalid dispute status filter", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    const response = await request(app)
      .get("/api/disputes/all?status=invalid_status")
      .set("Authorization", "Bearer admin-token");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid dispute status"
    );

    expect(getAllDisputesService).not.toHaveBeenCalled();
  });

  // ==========================================
  // ADMIN - UPDATE DISPUTE STATUS API TESTS
  // ==========================================

  // TEST 15: Admin successfully updates dispute status
  test("Should allow admin to update dispute status", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    updateDisputeStatusService.mockResolvedValue({
      _id: "dispute123",
      transactionId: "UPI-TEST-1001",
      status: "resolved",
    });

    const response = await request(app)
      .patch("/api/disputes/dispute123/status")
      .set("Authorization", "Bearer admin-token")
      .send({
        status: "resolved",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.dispute.status).toBe("resolved");

    expect(updateDisputeStatusService).toHaveBeenCalledWith(
      "dispute123",
      "resolved"
    );
  });

  // TEST 16: Normal user cannot update dispute status
  test("Should reject normal user from updating dispute status", async () => {
    const response = await request(app)
      .patch("/api/disputes/dispute123/status")
      .set("Authorization", "Bearer user-token")
      .send({
        status: "resolved",
      });

    expect(response.statusCode).toBe(403);

    expect(updateDisputeStatusService).not.toHaveBeenCalled();
  });

  // TEST 17: Invalid dispute status
  test("Should reject invalid dispute status", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    const response = await request(app)
      .patch("/api/disputes/dispute123/status")
      .set("Authorization", "Bearer admin-token")
      .send({
        status: "invalid_status",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid dispute status"
    );

    expect(updateDisputeStatusService).not.toHaveBeenCalled();
  });

  // TEST 18: Dispute not found
  test("Should return 404 when dispute is not found", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    updateDisputeStatusService.mockResolvedValue(null);

    const response = await request(app)
      .patch("/api/disputes/dispute123/status")
      .set("Authorization", "Bearer admin-token")
      .send({
        status: "resolved",
      });

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe(
      "Dispute not found"
    );
  });

  // ==========================================
  // ADMIN - GET DISPUTE STATISTICS API TESTS
  // ==========================================

  // TEST 19: Admin can get dispute statistics
  test("Should allow admin to get dispute statistics", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    getDisputeStatsService.mockResolvedValue({
      total: 10,
      pending: 3,
      underReview: 2,
      resolved: 4,
      rejected: 1,
      totalAmount: 5000,
    });

    const response = await request(app)
      .get("/api/disputes/stats")
      .set("Authorization", "Bearer admin-token");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.stats.total).toBe(10);

    expect(getDisputeStatsService).toHaveBeenCalled();
  });

  // TEST 20: Normal user cannot access statistics
  test("Should reject normal user from getting statistics", async () => {
    const response = await request(app)
      .get("/api/disputes/stats")
      .set("Authorization", "Bearer user-token");

    expect(response.statusCode).toBe(403);

    expect(getDisputeStatsService).not.toHaveBeenCalled();
  });

  // TEST 21: Missing authentication
  test("Should reject statistics request without token", async () => {
    const response = await request(app)
      .get("/api/disputes/stats");

    expect(response.statusCode).toBe(401);

    expect(getDisputeStatsService).not.toHaveBeenCalled();
  });

  // TEST 22: Statistics service error
  test("Should handle statistics service error", async () => {
    jwt.verify.mockReturnValue({
      userId: "admin123",
      role: "admin",
    });

    getDisputeStatsService.mockRejectedValue(
      new Error("Database failure")
    );

    const response = await request(app)
      .get("/api/disputes/stats")
      .set("Authorization", "Bearer admin-token");

    expect(response.statusCode).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal server error");
  });

});
