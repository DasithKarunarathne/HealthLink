process.env.PORT = "4001";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-appointment-test";
process.env.JWT_ACCESS_SECRET = "test-appointment-jwt-secret";

const { ServiceError, authHeaderFromReq } = require("../src/services/appointmentService");

describe("appointmentService pure helpers", () => {
  it("ServiceError sets statusCode, message, and optional details", () => {
    const err = new ServiceError(409, "Slot already booked", { slot: "10:00" });
    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(409);
    expect(err.message).toBe("Slot already booked");
    expect(err.details).toEqual({ slot: "10:00" });
  });

  it("authHeaderFromReq extracts authorization header or returns empty object", () => {
    expect(authHeaderFromReq({ headers: { authorization: "Bearer abc" } })).toEqual({
      authorization: "Bearer abc"
    });
    expect(authHeaderFromReq({ headers: {} })).toEqual({ authorization: "" });
  });
});
