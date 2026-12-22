
jest.mock("../models/user", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

jest.mock("bcrypt", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock("jsonwebtoken", () => ({
  sign: jest.fn(),
}));

// RESEND EMAIL MOCK
jest.mock("../config/emailConfig", () => {
  const mockSend = jest.fn();

  const mockGetResend = jest.fn(() => ({
    emails: {
      send: mockSend,
    },
  }));

  mockGetResend.mockSend = mockSend;

  return mockGetResend;
});

const User = require("../models/user");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const getResend = require("../config/emailConfig");

const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  getProtectedUser,
} = require("../controllers/authController");

// Reusable mock response
const mockResponse = () => {
  const res = {};

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);

  return res;
};

describe("Authentication Controller Unit Tests", () => {
  let req;
  let res;

  beforeEach(() => {
    jest.clearAllMocks();

    // Reset Resend email mock
    getResend.mockSend.mockReset();

    req = {
      body: {},
      params: {},
      user: {},
    };

    res = mockResponse();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // REGISTER USER
  describe("registerUser", () => {
    test("should return 400 when required fields are missing", async () => {
      req.body = { name: "Test User" };

      await registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "All fields are required",
      });
    });

    test("should return 400 for invalid email", async () => {
      req.body = {
        name: "Test User",
        email: "invalid-email",
        mobile: "9876543210",
        password: "password123",
      };

      await registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Please enter a valid email address",
      });
    });

    test("should return 400 when email already exists", async () => {
      req.body = {
        name: "Test User",
        email: "TEST@GMAIL.COM",
        mobile: "9876543210",
        password: "password123",
      };

      User.findOne.mockResolvedValue({ email: "test@gmail.com" });

      await registerUser(req, res);

      expect(User.findOne).toHaveBeenCalledWith({
        email: "test@gmail.com",
      });

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Email already registered",
      });
    });

    test("should register user successfully", async () => {
      req.body = {
        name: "Test User",
        email: " TEST@GMAIL.COM ",
        mobile: "9876543210",
        password: "password123",
      };

      User.findOne.mockResolvedValue(null);

      bcrypt.hash.mockResolvedValue("hashedPassword");

      User.create.mockResolvedValue({
        _id: "user123",
        name: "Test User",
        email: "test@gmail.com",
        mobile: "9876543210",
        role: "user",
      });

      await registerUser(req, res);

      expect(bcrypt.hash).toHaveBeenCalledWith("password123", 10);

      expect(User.create).toHaveBeenCalledWith({
        name: "Test User",
        email: "test@gmail.com",
        mobile: "9876543210",
        password: "hashedPassword",
      });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "User registered successfully",
        user: {
          id: "user123",
          name: "Test User",
          email: "test@gmail.com",
          mobile: "9876543210",
          role: "user",
        },
      });
    });

    test("should return 500 when registration throws an error", async () => {
      req.body = {
        name: "Test User",
        email: "test@gmail.com",
        mobile: "9876543210",
        password: "password123",
      };

      User.findOne.mockRejectedValue(new Error("Database failure"));

      jest.spyOn(console, "error").mockImplementation(() => {});

      await registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Internal server error",
      });
    });
  });

  // LOGIN USER
  describe("loginUser", () => {
    test("should return 400 when email or password is missing", async () => {
      req.body = { email: "test@gmail.com" };

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Email and password are required",
      });
    });

    test("should return 401 when user does not exist", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "password123",
      };

      User.findOne.mockResolvedValue(null);

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Invalid email or password",
      });
    });

    test("should return 401 when password is incorrect", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "wrongpassword",
      };

      User.findOne.mockResolvedValue({
        password: "hashedPassword",
      });

      bcrypt.compare.mockResolvedValue(false);

      await loginUser(req, res);

      expect(bcrypt.compare).toHaveBeenCalledWith(
        "wrongpassword",
        "hashedPassword"
      );

      expect(res.status).toHaveBeenCalledWith(401);
    });

    test("should login successfully and return JWT token", async () => {
      req.body = {
        email: " TEST@GMAIL.COM ",
        password: "password123",
      };

      const user = {
        _id: "user123",
        name: "Test User",
        email: "test@gmail.com",
        password: "hashedPassword",
        role: "user",
      };

      User.findOne.mockResolvedValue(user);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue("mock-jwt-token");

      process.env.JWT_SECRET = "test-secret";

      await loginUser(req, res);

      expect(User.findOne).toHaveBeenCalledWith({
        email: "test@gmail.com",
      });

      expect(jwt.sign).toHaveBeenCalledWith(
        {
          userId: "user123",
          role: "user",
        },
        "test-secret",
        { expiresIn: "1h" }
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Login successful",
        token: "mock-jwt-token",
        user: {
          id: "user123",
          name: "Test User",
          email: "test@gmail.com",
          role: "user",
        },
      });
    });

    test("should return 500 when login throws an error", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "password123",
      };

      User.findOne.mockRejectedValue(new Error("Database failure"));

      jest.spyOn(console, "error").mockImplementation(() => {});

      await loginUser(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  // FORGOT PASSWORD
  describe("forgotPassword", () => {
    test("should return 400 when email is missing", async () => {
      await forgotPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Email is required",
      });
    });

    test("should return generic success when user does not exist", async () => {
      req.body = { email: "unknown@gmail.com" };

      User.findOne.mockResolvedValue(null);

      await forgotPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(200);

      // No email should be sent when user does not exist
      expect(getResend.mockSend).not.toHaveBeenCalled();
    });

    test("should generate reset token and send email successfully", async () => {
      req.body = { email: " TEST@GMAIL.COM " };

      const user = {
        name: "Test User",
        email: "test@gmail.com",
        resetPasswordToken: null,
        resetPasswordExpires: null,
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(user);

      // Mock successful Resend response
      getResend.mockSend.mockResolvedValue({
        data: { id: "email123" },
        error: null,
      });

      process.env.FRONTEND_RESET_URL = "http://localhost:5173";
      process.env.EMAIL_FROM =
        "UPI Dispute Portal <onboarding@resend.dev>";

      await forgotPassword(req, res);

      expect(User.findOne).toHaveBeenCalledWith({
        email: "test@gmail.com",
      });

      expect(user.resetPasswordToken).toMatch(/^[a-f0-9]{64}$/);
      expect(user.resetPasswordExpires).toBeGreaterThan(Date.now());

      expect(user.save).toHaveBeenCalled();

      // Verify Resend email request
      expect(getResend.mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          from: process.env.EMAIL_FROM,
          to: "test@gmail.com",
          subject: "UPI Dispute Portal - Password Reset",
        })
      );

      expect(res.status).toHaveBeenCalledWith(200);
    });

    test("should return 500 when forgot password fails", async () => {
      req.body = { email: "test@gmail.com" };

      User.findOne.mockRejectedValue(new Error("Database failure"));

      jest.spyOn(console, "error").mockImplementation(() => {});

      await forgotPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Unable to process password reset request",
      });
    });
  });

  // RESET PASSWORD
  describe("resetPassword", () => {
    test("should return 400 when new password is missing", async () => {
      req.params.token = "reset-token";

      await resetPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "New password is required",
      });
    });

    test("should return 400 when password is shorter than 8 characters", async () => {
      req.params.token = "reset-token";
      req.body.password = "1234567";

      await resetPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    });

    test("should reject invalid or expired reset token", async () => {
      req.params.token = "invalid-token";
      req.body.password = "newpassword123";

      User.findOne.mockResolvedValue(null);

      await resetPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Invalid or expired password reset token",
      });
    });

    test("should reset password successfully", async () => {
      req.params.token = "valid-reset-token";
      req.body.password = "newpassword123";

      const user = {
        password: "oldPassword",
        resetPasswordToken: "old-token",
        resetPasswordExpires: Date.now() + 60000,
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(user);
      bcrypt.hash.mockResolvedValue("newHashedPassword");

      await resetPassword(req, res);

      expect(bcrypt.hash).toHaveBeenCalledWith("newpassword123", 10);

      expect(user.password).toBe("newHashedPassword");
      expect(user.resetPasswordToken).toBeNull();
      expect(user.resetPasswordExpires).toBeNull();

      expect(user.save).toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Password reset successfully",
      });
    });

    test("should return 500 when reset password fails", async () => {
      req.params.token = "valid-reset-token";
      req.body.password = "newpassword123";

      User.findOne.mockRejectedValue(new Error("Database failure"));

      jest.spyOn(console, "error").mockImplementation(() => {});

      await resetPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Internal server error",
      });
    });
  });

  // PROTECTED USER
  describe("getProtectedUser", () => {
    test("should return protected user details", () => {
      req.user = {
        userId: "user123",
        role: "admin",
      };

      getProtectedUser(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Token is valid",
        user: {
          userId: "user123",
          role: "admin",
        },
      });
    });
  });
});
