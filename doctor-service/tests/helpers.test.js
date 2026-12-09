process.env.PORT = "4002";
process.env.MONGODB_URI = "mongodb://localhost:27017/healthlink-doctor-test";
process.env.JWT_ACCESS_SECRET = "test-doctor-jwt-secret";

const { resolveDoctorSpecialty } = require("../src/constants/doctorSpecialties");

describe("doctorSpecialties helper", () => {
  it("resolves exact specialties and aliases", () => {
    expect(resolveDoctorSpecialty("Cardiologist")).toBe("Cardiologist");
    expect(resolveDoctorSpecialty("gp")).toBe("General Physician (General Practitioner)");
    expect(resolveDoctorSpecialty("unknown")).toBeNull();
  });
});
