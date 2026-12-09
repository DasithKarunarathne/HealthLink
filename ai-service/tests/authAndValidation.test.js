process.env.PORT = "4005";
process.env.JWT_SECRET = "test-ai-jwt-secret";

jest.mock("../src/models/symptomModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
}));

jest.mock("axios", () => ({
  create: jest.fn(() => ({
    get: jest.fn(),
    post: jest.fn()
  })),
  post: jest.fn()
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });

describe("Auth & role middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/ai/symptoms/history");
    expect(res.status).toBe(401);
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/ai/symptoms/history")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
  });

  it("returns 403 when doctor accesses patient-only analyze route", async () => {
    const token = signToken({ sub: "doctor-1", role: "doctor" });
    const res = await request(app)
      .post("/api/ai/symptoms/analyze")
      .set("Authorization", `Bearer ${token}`)
      .send({ symptoms: "Persistent headache and fever for two days" });
    expect(res.status).toBe(403);
  });
});

describe("Request validation failures and 404", () => {
  const patientToken = signToken({ sub: "patient-1", role: "patient" });

  it("POST /api/ai/symptoms/analyze rejects short symptoms and invalid severity", async () => {
    const res = await request(app)
      .post("/api/ai/symptoms/analyze")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ symptoms: "short", severity: "extreme", age: 200 });
    expect([400, 422]).toContain(res.status);
  });

  it("GET /api/ai/symptoms/history rejects invalid page and limit", async () => {
    const res = await request(app)
      .get("/api/ai/symptoms/history?page=0&limit=500")
      .set("Authorization", `Bearer ${patientToken}`);
    expect([400, 422]).toContain(res.status);
  });

  it("GET /api/ai/symptoms/:id rejects invalid Mongo ID", async () => {
    const res = await request(app)
      .get("/api/ai/symptoms/not-a-mongo-id")
      .set("Authorization", `Bearer ${patientToken}`);
    expect([400, 422]).toContain(res.status);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/nonexistent");
    expect(res.status).toBe(404);
  });
});
