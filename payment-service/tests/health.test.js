process.env.PORT = process.env.PORT || "4006";
process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/healthlink-payment-test";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  it("returns 200 and service health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Payment service healthy"
    });
  });
});
