process.env.PORT = "4007";
process.env.EMAIL_USER = "test@example.com";
process.env.EMAIL_PASS = "test-pass";
process.env.EMAIL_FROM = "test@example.com";
process.env.AUTH_REQUIRED = "true";
process.env.JWT_SECRET = "test-notification-jwt-secret";

jest.mock("../src/models/NotificationLog", () => ({
  create: jest.fn(),
  find: jest.fn()
}));

jest.mock("nodemailer", () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn().mockResolvedValue({ messageId: "mock-id" })
  }))
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });

describe("Auth middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).post("/api/notifications/send-email").send({});
    expect(res.status).toBe(401);
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .post("/api/notifications/send-email")
      .set("Authorization", "Bearer invalid.token.here")
      .send({});
    expect(res.status).toBe(401);
  });
});

describe("Request validation failures and 404", () => {
  const token = signToken({ sub: "user-1", role: "admin" });

  it("POST /api/notifications/send-email rejects empty body", async () => {
    const res = await request(app)
      .post("/api/notifications/send-email")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect([400, 422]).toContain(res.status);
  });

  it("POST /api/notifications/appointment-confirmation rejects empty body", async () => {
    const res = await request(app)
      .post("/api/notifications/appointment-confirmation")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect([400, 422]).toContain(res.status);
  });

  it("POST /api/notifications/payment-success rejects empty body", async () => {
    const res = await request(app)
      .post("/api/notifications/payment-success")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect([400, 422]).toContain(res.status);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/unknown-route");
    expect(res.status).toBe(404);
  });
});
