import { describe, expect, it } from "vitest";
import { GATEWAY_HEADERS, Velobase, VelobaseError } from "../../src";
import { installMockFetch, pathOf, queryOf } from "./helpers";

const BASE = "https://api.example.com";

function client() {
  return new Velobase({
    apiKey: "vb_test",
    baseUrl: BASE,
    timeout: 5_000,
    maxRetries: 0,
  });
}

describe("GATEWAY_HEADERS", () => {
  it("exports stable Velobase gateway header names", () => {
    expect(GATEWAY_HEADERS).toEqual({
      customer: "X-Velobase-Customer",
      traceId: "X-Velobase-Trace-Id",
    });
  });
});

describe("usage.list", () => {
  it("GETs /v1/usage with snake_case query params", async () => {
    const { calls } = installMockFetch([
      {
        body: {
          object: "list",
          data: [
            {
              id: "usage_1",
              object: "usage",
              customer_id: "user_123",
              model: "deepseek-test",
              model_display_name: "DeepSeek Test",
              provider: "deepseek",
              transaction_id: "proxy_txn_1",
              trace_id: "turn_1",
              prompt_tokens: 10,
              completion_tokens: 20,
              cache_read_tokens: 0,
              cache_write_tokens: 0,
              cache_write_1h_tokens: 0,
              cache_write_total_tokens: 0,
              customer_cost_credits: 123,
              customer_cost_usd: "0.000123",
              status: "settled",
              upstream_status: 200,
              error_code: null,
              usage_source: "provider",
              usage_unavailable_reason: null,
              tool_call_count: 1,
              tool_names: ["search"],
              settle_retry_count: 0,
              stream: true,
              duration_ms: 456,
              created: 1783296000,
            },
          ],
          has_more: false,
          next_cursor: null,
        },
      },
    ]);

    const res = await client().usage.list({
      customerId: "user_123",
      model: "deepseek-test",
      transactionId: "proxy_txn_1",
      traceId: "turn_1",
      cursor: "usage_0",
      limit: 10,
    });

    expect(pathOf(calls[0]!.url)).toBe(`${BASE}/v1/usage`);
    expect(queryOf(calls[0]!.url)).toEqual({
      customer_id: "user_123",
      model: "deepseek-test",
      transaction_id: "proxy_txn_1",
      trace_id: "turn_1",
      cursor: "usage_0",
      limit: "10",
    });
    expect(res.data[0]).toMatchObject({
      customerId: "user_123",
      transactionId: "proxy_txn_1",
      traceId: "turn_1",
      customerCostCredits: 123,
      cacheWrite1hTokens: 0,
    });
  });

  it("maps paginated usage list cursors", async () => {
    const { calls } = installMockFetch([
      {
        body: {
          object: "list",
          data: [],
          has_more: true,
          next_cursor: "usage_next",
        },
      },
    ]);

    const res = await client().usage.list({ limit: 1 });

    expect(pathOf(calls[0]!.url)).toBe(`${BASE}/v1/usage`);
    expect(res.hasMore).toBe(true);
    expect(res.nextCursor).toBe("usage_next");
  });
});

describe("receipts.get", () => {
  it("GETs /v1/billing/receipts/<transactionId>", async () => {
    const { calls } = installMockFetch([
      {
        body: {
          object: "billing.receipt",
          transaction_id: "proxy_txn/1",
          status: "settled",
          customer_id: "user_123",
          trace_id: "turn_1",
          model: "deepseek-test",
          model_display_name: "DeepSeek Test",
          provider: "deepseek",
          stream: true,
          usage: {
            prompt_tokens: 10,
            completion_tokens: 20,
            cache_read_tokens: 0,
            cache_write_tokens: 0,
            cache_write_1h_tokens: 0,
            cache_write_total_tokens: 0,
          },
          usage_source: "provider",
          usage_unavailable_reason: null,
          tool_call_count: 1,
          tool_names: ["search"],
          cost: { credits: 123, usd: "0.000123" },
          frozen: { credits: 200, usd: "0.000200" },
          balance: { credits: 1000, usd: "0.001000" },
          balance_source: "after_settle",
          settle_retry_count: 0,
          error: null,
          upstream: { status: 200, error_code: null },
          duration_ms: 456,
          created: 1783296000,
        },
      },
    ]);

    const res = await client().receipts.get("proxy_txn/1");

    expect(calls[0]!.method).toBe("GET");
    expect(calls[0]!.url).toBe(
      `${BASE}/v1/billing/receipts/${encodeURIComponent("proxy_txn/1")}`,
    );
    expect(res).toMatchObject({
      transactionId: "proxy_txn/1",
      traceId: "turn_1",
      cost: { credits: 123, usd: "0.000123" },
      upstream: { status: 200, errorCode: null },
    });
  });

  it("throws VelobaseError(not_found) for missing receipts", async () => {
    installMockFetch([
      {
        status: 404,
        body: {
          error: {
            type: "not_found",
            code: "not_found",
            message: "Receipt not found",
          },
        },
      },
    ]);

    await expect(client().receipts.get("missing")).rejects.toMatchObject({
      name: "VelobaseError",
      status: 404,
      type: "not_found",
      code: "not_found",
    } satisfies Partial<VelobaseError>);
  });
});
