process.env.PORT = "4000";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-auth-test";
process.env.JWT_ACCESS_SECRET = "test-auth-access-secret";
process.env.JWT_REFRESH_SECRET = "test-auth-refresh-secret";
process.env.ACCESS_TOKEN_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN = "7d";
process.env.BCRYPT_SALT_ROUNDS = "10";

const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  it("returns 200 and service health status", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Auth service is healthy"
    });
  });
});
