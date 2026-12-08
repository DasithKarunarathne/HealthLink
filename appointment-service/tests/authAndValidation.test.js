process.env.PORT = "4001";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-appointment-test";
process.env.JWT_ACCESS_SECRET = "test-appointment-jwt-secret";

jest.mock("../src/models/appointmentModel", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn()
}));

jest.mock("../src/models/doctorAvailabilityModel", () => ({
  findOne: jest.fn(),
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

jest.mock("../src/realtime/socketServer", () => ({
  emitAppointmentEvent: jest.fn()
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: "1h" });

describe("Auth middleware", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/appointments/doctors");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Access token is required");
  });

  it("returns 401 when Bearer token is invalid", async () => {
    const res = await request(app)
      .get("/api/appointments/doctors")
      .set("Authorization", "Bearer invalid.token.here");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid or expired access token");
  });

  it("returns 401 when token payload has no userId or sub", async () => {
    const token = signToken({ role: "patient" });
    const res = await request(app)
      .get("/api/appointments/doctors")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid access token");
  });
});

describe("Request validation failures and 404", () => {
  const patientToken = signToken({ sub: "patient-1", role: "patient" });

  it("GET /api/appointments/doctors rejects invalid ISO availability date", async () => {
    const res = await request(app)
      .get("/api/appointments/doctors?availability=not-a-date")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/appointments/doctors/:doctorId/availability rejects invalid dates", async () => {
    const res = await request(app)
      .post("/api/appointments/doctors/doc-1/availability")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ startAt: "invalid", endAt: "" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("POST /api/appointments rejects missing required fields", async () => {
    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ durationMinutes: 5 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("GET /api/appointments/:id rejects invalid Mongo ID", async () => {
    const res = await request(app)
      .get("/api/appointments/not-a-mongo-id")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("PATCH /api/appointments/:id/status rejects invalid status", async () => {
    const res = await request(app)
      .patch("/api/appointments/507f1f77bcf86cd799439011/status")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ status: "unknown" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app)
      .get("/api/nonexistent-route")
      .set("Authorization", `Bearer ${patientToken}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Route not found");
  });
});
