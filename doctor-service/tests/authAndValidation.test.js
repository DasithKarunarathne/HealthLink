process.env.PORT = "4002";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-doctor-test";
process.env.JWT_ACCESS_SECRET = "test-doctor-jwt-secret";
process.env.INTERNAL_SERVICE_API_KEY = "test-internal-key";

jest.mock("../src/models/doctorModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
}));

jest.mock("../src/models/prescriptionModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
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

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: "1h" });

describe("Auth & role middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/doctors/profile");
    expect(res.status).toBe(401);
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/doctors/profile")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
  });

  it("returns 403 when patient accesses doctor/admin route", async () => {
    const token = signToken({ sub: "patient-1", role: "patient" });
    const res = await request(app)
      .get("/api/doctors/profile")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("returns 403 when doctor accesses admin-only verify route", async () => {
    const token = signToken({ sub: "doctor-1", role: "doctor" });
    const res = await request(app)
      .patch("/api/doctors/507f1f77bcf86cd799439011/verify")
      .set("Authorization", `Bearer ${token}`)
      .send({ isVerified: true });
    expect(res.status).toBe(403);
  });

  it("returns 401/403 on internal route without valid internal key", async () => {
    const res = await request(app).post("/api/doctors/internal/register").send({});
    expect([401, 403]).toContain(res.status);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/unknown-route");
    expect(res.status).toBe(404);
  });
});
