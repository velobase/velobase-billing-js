import { describe, expect, it } from "vitest";
import {
  parseGatewayInsufficientBalance,
  VelobaseError,
} from "../../src/errors";

describe("parseGatewayInsufficientBalance", () => {
  it("parses the gateway 402 insufficient balance body", () => {
    const parsed = parseGatewayInsufficientBalance({
      status: 402,
      error: {
        type: "insufficient_balance",
        code: "insufficient_balance",
        message: "Insufficient balance",
        required_credits: 1500000,
        available_credits: 250000,
        estimated_credits: 1500000,
        required_usd: "1.500000",
        available_usd: "0.250000",
      },
    });

    expect(parsed).toEqual({
      requiredCredits: 1500000,
      availableCredits: 250000,
      estimatedCredits: 1500000,
      requiredUsd: "1.500000",
      availableUsd: "0.250000",
    });
  });

  it("parses AI SDK wrapped gateway errors", () => {
    const parsed = parseGatewayInsufficientBalance({
      name: "APICallError",
      cause: {
        response: {
          statusCode: 402,
          body: {
            error: {
              code: "insufficient_balance",
              requiredCredits: 2000000,
              availableCredits: 1000000,
            },
          },
        },
      },
    });

    expect(parsed).toMatchObject({
      requiredCredits: 2000000,
      availableCredits: 1000000,
      estimatedCredits: null,
    });
  });

  it("parses VelobaseError details", () => {
    const err = new VelobaseError({
      status: 402,
      code: "insufficient_balance",
      type: "bad_request",
      message: "Insufficient balance",
      details: {
        required_credits: 3000000,
        available_credits: 0,
      },
    });

    expect(parseGatewayInsufficientBalance(err)).toMatchObject({
      requiredCredits: 3000000,
      availableCredits: 0,
    });
  });

  it("returns null for non-paywall errors", () => {
    expect(
      parseGatewayInsufficientBalance({
        status: 429,
        error: { code: "rate_limit_exceeded", required_credits: 10 },
      }),
    ).toBeNull();
  });
});
