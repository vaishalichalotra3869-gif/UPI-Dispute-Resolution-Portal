
const request = require("supertest");

// Mock User model
// Mock User model
jest.mock("../models/user", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

// Mock bcrypt
jest.mock("bcrypt", () => ({
  hash: jest.fn(),
}));

const app = require("../app");
const User = require("../models/user");
const bcrypt = require("bcrypt");

describe("Registration API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const validUser = {
    name: "Test User",
    email: "test@gmail.com",
    mobile: "9876543210",
    password: "Password@123",
  };

  // TEST 1: Successful registration
  test("Should register a new user successfully", async () => {
    User.findOne.mockResolvedValue(null);

    bcrypt.hash.mockResolvedValue("hashedPassword");

    User.create.mockResolvedValue({
      _id: "user123",
      name: "Test User",
      email: "test@gmail.com",
      mobile: 9876543210,
      role: "user",
    });

    const response = await request(app)
      .post("/api/auth/register")
      .send(validUser);

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "User registered successfully"
    );

    expect(bcrypt.hash).toHaveBeenCalledWith(
      validUser.password,
      10
    );

    expect(User.create).toHaveBeenCalledWith({
      name: validUser.name,
      email: validUser.email,
      mobile: validUser.mobile,
      password: "hashedPassword",
    });
  });

  // TEST 2: Missing required fields
  test("Should reject registration when required fields are missing", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@gmail.com",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "All fields are required"
    );
  });

  // TEST 3: Invalid email
  test("Should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        email: "invalid-email",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please enter a valid email address"
    );
  });

  // TEST 4: Existing email
  test("Should reject registration when email already exists", async () => {
    User.findOne.mockResolvedValue({
      email: "test@gmail.com",
    });

    const response = await request(app)
      .post("/api/auth/register")
      .send(validUser);

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Email already registered"
    );
  });

});
