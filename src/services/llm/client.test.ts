import { beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
  create: vi.fn(),
  constructor: vi.fn(),
}));

vi.mock("openai", () => ({ default: class {
  chat = { completions: { create: sdk.create } };
  constructor(options: unknown) { sdk.constructor(options); }
} }));

import { createLlmClient } from "./client";

describe("createLlmClient", () => {
  beforeEach(() => { sdk.create.mockReset(); sdk.constructor.mockReset(); });

  it("requires all three configuration values", () => {
    expect(() => createLlmClient({ baseUrl: "", apiKey: "key", model: "model" })).toThrow("LLM_BASE_URL");
    expect(() => createLlmClient({ baseUrl: "url", apiKey: "", model: "model" })).toThrow("LLM_API_KEY");
    expect(() => createLlmClient({ baseUrl: "url", apiKey: "key", model: "" })).toThrow("LLM_MODEL");
  });

  it("sends a strict JSON schema at temperature zero to the configured model", async () => {
    sdk.create.mockResolvedValue({ choices: [{ message: { content: '{"adults":2}' } }] });
    const client = createLlmClient({ baseUrl: "https://llm.example/v1", apiKey: "test-key", model: "test-model" });
    const schema = { name: "trip_turn", schema: { type: "object" } };
    expect(await client.completeJson("system", "user", schema)).toBe('{"adults":2}');
    expect(sdk.constructor).toHaveBeenCalledWith({ baseURL: "https://llm.example/v1", apiKey: "test-key" });
    expect(sdk.create).toHaveBeenCalledWith({
      model: "test-model", temperature: 0,
      response_format: { type: "json_schema", json_schema: { name: "trip_turn", schema: { type: "object" }, strict: true } },
      messages: [{ role: "system", content: "system" }, { role: "user", content: "user" }],
    });
  });

  it("rejects a response without text", async () => {
    sdk.create.mockResolvedValue({ choices: [{ message: { content: null } }] });
    await expect(createLlmClient({ baseUrl: "url", apiKey: "key", model: "model" }).completeJson("s", "u", { name: "n", schema: {} })).rejects.toThrow("LLM 응답");
  });
});
