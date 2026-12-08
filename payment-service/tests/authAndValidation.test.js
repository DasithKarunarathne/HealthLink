process.env.PORT = process.env.PORT || "4006";
process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/healthlink-payment-test";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

jest.mock("../src/models/paymentModel", () => ({
  Payment: {
    findOne: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    create: jest.fn()
  }
}));

jest.mock("axios", () => ({
  create: jest.fn(() => ({
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn()
  }))
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signToken = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });

describe("Auth middleware & role guards", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/payments/admin/transactions");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Access token is required");
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/payments/admin/transactions")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid or expired access token");
  });

  it("returns 401 when token payload has no user id", async () => {
    const token = signToken({ role: "patient" });
    const res = await request(app)
      .get("/api/payments/admin/transactions")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid access token");
  });

  it("returns 403 when role is not permitted", async () => {
    const token = signToken({ sub: "user-1", role: "patient" });
    const res = await request(app)
      .get("/api/payments/admin/transactions")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Forbidden: insufficient role permissions");
  });
});

describe("Request validation failures", () => {
  const patientToken = signToken({ sub: "patient-1", role: "patient" });
  const adminToken = signToken({ sub: "admin-1", role: "admin" });

  it("POST /api/payments/requests rejects missing orderId and invalid amount", async () => {
    const res = await request(app)
      .post("/api/payments/requests")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ amount: -10 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/payments/create-intent rejects invalid currency and missing appointmentId", async () => {
    const res = await request(app)
      .post("/api/payments/create-intent")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ amount: 50, currency: "EUR" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/payments/verify rejects when both paymentId and paymentIntentId are missing", async () => {
    const res = await request(app)
      .post("/api/payments/verify")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/payments/verify-otp rejects invalid paymentId and non-6-digit otp", async () => {
    const res = await request(app)
      .post("/api/payments/verify-otp")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ paymentId: "not-a-mongo-id", otp: "12ab" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/payments/verify-slip rejects invalid action", async () => {
    const res = await request(app)
      .post("/api/payments/verify-slip")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ paymentId: "507f1f77bcf86cd799439011", action: "unknown" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("GET /api/payments/status/:paymentId rejects invalid Mongo ID", async () => {
    const res = await request(app)
      .get("/api/payments/status/invalid-id")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app)
      .get("/api/unknown-route")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Route not found");
  });
});
