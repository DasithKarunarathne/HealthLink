process.env.PORT = "4007";
process.env.EMAIL_USER = "test@example.com";
process.env.EMAIL_PASS = "test-pass";
process.env.EMAIL_FROM = "test@example.com";

const request = require("supertest");
const app = require("../src/app");

describe("GET /health", () => {
  it("returns 200 and service health status", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: "Notification service healthy"
    });
  });
});
