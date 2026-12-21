
const request = require("supertest");

jest.mock("../models/user", () => ({
  findOne: jest.fn(),
}));

jest.mock("bcrypt", () => ({
  compare: jest.fn(),
}));

jest.mock("jsonwebtoken", () => ({
  sign: jest.fn(),
}));

const User = require("../models/user");
const app = require("../app");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

describe("Login API Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // TEST 1: Successful login
  test("Should login successfully with correct credentials", async () => {
    User.findOne.mockResolvedValue({
      _id: "user123",
      name: "Test User",
      email: "test@gmail.com",
      password: "hashedPassword",
      role: "user",
    });

    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue("mock-jwt-token");

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@gmail.com",
        password: "Password@123",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.token).toBe("mock-jwt-token");
  });

  // TEST 2: Incorrect password
  test("Should reject login with incorrect password", async () => {
    User.findOne.mockResolvedValue({
      email: "test@gmail.com",
      password: "hashedPassword",
    });

    bcrypt.compare.mockResolvedValue(false);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@gmail.com",
        password: "WrongPassword",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

  // TEST 3: Incorrect email
  test("Should reject login if email does not exist", async () => {
    User.findOne.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "wrong@gmail.com",
        password: "Password@123",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

  // TEST 4: Missing email
  test("Should reject login when email is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        password: "Password@123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Email and password are required"
    );
  });

  // TEST 5: Missing password
  test("Should reject login when password is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@gmail.com",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Email and password are required"
    );
  });
});
