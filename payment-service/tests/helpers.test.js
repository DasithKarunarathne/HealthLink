process.env.PORT = process.env.PORT || "4006";
process.env.MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/healthlink-payment-test";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

const { toMinorUnits, mapStripeIntentStatus } = require("../src/services/stripeService");
const { isAllowedSlipMimeType, buildSlipUrl } = require("../src/services/uploadService");

describe("stripeService pure helpers", () => {
  it("toMinorUnits converts major currency amounts to rounded minor units", () => {
    expect(toMinorUnits(10)).toBe(1000);
    expect(toMinorUnits(19.99)).toBe(1999);
    expect(toMinorUnits("25.5")).toBe(2550);
  });

  it("mapStripeIntentStatus maps Stripe statuses to internal payment statuses", () => {
    expect(mapStripeIntentStatus("succeeded")).toBe("succeeded");
    expect(mapStripeIntentStatus("canceled")).toBe("failed");
    expect(mapStripeIntentStatus("requires_payment_method")).toBe("failed");
    expect(mapStripeIntentStatus("processing")).toBe("pending");
    expect(mapStripeIntentStatus("requires_confirmation")).toBe("pending");
  });
});

describe("uploadService pure helpers", () => {
  it("isAllowedSlipMimeType accepts jpeg, jpg, and png case-insensitively", () => {
    expect(isAllowedSlipMimeType("image/jpeg")).toBe(true);
    expect(isAllowedSlipMimeType("IMAGE/PNG")).toBe(true);
    expect(isAllowedSlipMimeType("image/jpg")).toBe(true);
    expect(isAllowedSlipMimeType("application/pdf")).toBe(false);
    expect(isAllowedSlipMimeType("")).toBe(false);
  });

  it("buildSlipUrl constructs a normalized relative upload path", () => {
    expect(buildSlipUrl("slip-123.png")).toBe("uploads/slip-123.png");
  });
});
