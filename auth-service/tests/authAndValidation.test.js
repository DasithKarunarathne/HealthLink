process.env.PORT = "4000";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-auth-test";
process.env.JWT_ACCESS_SECRET = "test-auth-access-secret";
process.env.JWT_REFRESH_SECRET = "test-auth-refresh-secret";
process.env.ACCESS_TOKEN_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN = "7d";
process.env.BCRYPT_SALT_ROUNDS = "10";
process.env.INTERNAL_SERVICE_API_KEY = "test-internal-key";

jest.mock("../src/models/User", () => ({
  findOne: jest.fn(),
  findById: jest.fn((id) =>
    Promise.resolve({
      _id: id,
      role: id === "admin-1" ? "Admin" : "patient",
      isActive: true
    })
  ),
  find: jest.fn(),
  create: jest.fn()
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signAccessToken = (payload) =>
  jwt.sign(
    { tokenType: "access", ...payload },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" }
  );

describe("Auth & role middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
  });

  it("returns 403 when patient accesses admin-only route", async () => {
    const token = signAccessToken({ sub: "user-1", role: "patient" });
    const res = await request(app)
      .get("/api/auth/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("returns 200 when admin accesses admin-only route", async () => {
    const token = signAccessToken({ sub: "admin-1", role: "Admin" });
    const res = await request(app)
      .get("/api/auth/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it("returns 401/403 on internal route without valid internal key", async () => {
    const res = await request(app).get("/api/auth/internal/users/123");
    expect([401, 403]).toContain(res.status);
  });
});

describe("Request validation failures and 404", () => {
  it("POST /api/auth/register rejects invalid payload", async () => {
    const res = await request(app).post("/api/auth/register").send({
      fullName: "ab",
      email: "not-an-email",
      password: "123"
    });
    expect([400, 422]).toContain(res.status);
  });

  it("POST /api/auth/login rejects missing credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect([400, 422]).toContain(res.status);
  });

  it("POST /api/auth/refresh rejects missing refreshToken", async () => {
    const res = await request(app).post("/api/auth/refresh").send({});
    expect([400, 422]).toContain(res.status);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/auth/does-not-exist");
    expect(res.status).toBe(404);
  });
});
