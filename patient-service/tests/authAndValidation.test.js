process.env.PORT = "4003";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-patient-test";
process.env.JWT_ACCESS_SECRET = "test-patient-jwt-secret";
process.env.INTERNAL_SERVICE_API_KEY = "test-internal-key";

jest.mock("../src/models/patientModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
}));

jest.mock("../src/models/reportModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: "1h" });

describe("Auth & role middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/patients/profile");
    expect(res.status).toBe(401);
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/patients/profile")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
  });

  it("returns 403 when patient accesses admin-only route", async () => {
    const token = signToken({ sub: "patient-1", role: "patient" });
    const res = await request(app)
      .get("/api/patients/admin-list")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("returns 401/403 on internal route without valid internal key", async () => {
    const res = await request(app).post("/api/patients/internal/register").send({});
    expect([401, 403]).toContain(res.status);
  });
});

describe("Request validation failures and 404", () => {
  const patientToken = signToken({ sub: "patient-1", role: "patient" });
  const doctorToken = signToken({ sub: "doctor-1", role: "doctor" });
  const adminToken = signToken({ sub: "admin-1", role: "admin" });

  it("POST /api/patients/register rejects missing userId and short fullName", async () => {
    const res = await request(app)
      .post("/api/patients/register")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ fullName: "ab", bloodGroup: "INVALID" });
    expect([400, 422]).toContain(res.status);
  });

  it("PUT /api/patients/profile rejects invalid dob and gender", async () => {
    const res = await request(app)
      .put("/api/patients/profile")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ dob: "not-a-date", gender: "invalid" });
    expect([400, 422]).toContain(res.status);
  });

  it("POST /api/patients/:id/prescriptions rejects empty medicines array", async () => {
    const res = await request(app)
      .post("/api/patients/patient-1/prescriptions")
      .set("Authorization", `Bearer ${doctorToken}`)
      .send({ medicines: [] });
    expect([400, 422]).toContain(res.status);
  });

  it("PATCH /api/patients/:id/status rejects invalid status", async () => {
    const res = await request(app)
      .patch("/api/patients/patient-1/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "deleted" });
    expect([400, 422]).toContain(res.status);
  });

  it("DELETE /api/patients/reports/:reportId rejects invalid Mongo ID", async () => {
    const res = await request(app)
      .delete("/api/patients/reports/not-a-mongo-id")
      .set("Authorization", `Bearer ${patientToken}`);
    expect([400, 422]).toContain(res.status);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/nonexistent");
    expect(res.status).toBe(404);
  });
});
