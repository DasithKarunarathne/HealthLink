process.env.PORT = "4000";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-auth-test";
process.env.JWT_ACCESS_SECRET = "test-auth-access-secret";
process.env.JWT_REFRESH_SECRET = "test-auth-refresh-secret";
process.env.ACCESS_TOKEN_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN = "7d";
process.env.BCRYPT_SALT_ROUNDS = "10";

const { resolveDoctorSpecialty } = require("../src/constants/doctorSpecialties");
const {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshToken
} = require("../src/utils/token");

describe("doctorSpecialties helper", () => {
  it("resolves exact specialties and aliases", () => {
    expect(resolveDoctorSpecialty("Cardiologist")).toBe("Cardiologist");
    expect(resolveDoctorSpecialty("gp")).toBe("General Physician (General Practitioner)");
    expect(resolveDoctorSpecialty("ent")).toBe("ENT Specialist (Otolaryngologist)");
    expect(resolveDoctorSpecialty("")).toBeNull();
    expect(resolveDoctorSpecialty("Unknown Specialty")).toBeNull();
  });
});

describe("token utils", () => {
  const user = { _id: "507f1f77bcf86cd799439011", role: "patient" };

  it("generates and verifies access tokens", () => {
    const token = generateAccessToken(user);
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe(user._id);
    expect(decoded.role).toBe("patient");
    expect(decoded.tokenType).toBe("access");
  });

  it("generates and verifies refresh tokens", () => {
    const token = generateRefreshToken(user);
    const decoded = verifyRefreshToken(token);
    expect(decoded.sub).toBe(user._id);
    expect(decoded.tokenType).toBe("refresh");
  });
});
