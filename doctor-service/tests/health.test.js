process.env.PORT = "4002";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-doctor-test";
process.env.JWT_ACCESS_SECRET = "test-doctor-jwt-secret";

const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  it("returns 200 and service health status", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Doctor service healthy"
    });
  });
});
