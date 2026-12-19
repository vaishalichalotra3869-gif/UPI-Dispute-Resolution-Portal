
const request = require("supertest");
const app = require("../app");

describe("Health API Tests", () => {
  test("GET /api/health should return 200", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Backend is working",
    });
  });
});
