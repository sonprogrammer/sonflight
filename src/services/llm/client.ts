import OpenAI from "openai";

export interface JsonSchema {
  name: string;
  schema: Record<string, unknown>;
}

export interface ChatCompleter {
  completeJson(system: string, user: string, schema: JsonSchema): Promise<string>;
}

export function createLlmClient(env?: { baseUrl: string; apiKey: string; model: string }): ChatCompleter {
  const baseUrl = env?.baseUrl ?? process.env.LLM_BASE_URL;
  const apiKey = env?.apiKey ?? process.env.LLM_API_KEY;
  const model = env?.model ?? process.env.LLM_MODEL;
  if (!baseUrl) throw new Error("LLM_BASE_URL 환경변수가 필요합니다.");
  if (!apiKey) throw new Error("LLM_API_KEY 환경변수가 필요합니다.");
  if (!model) throw new Error("LLM_MODEL 환경변수가 필요합니다.");

  const client = new OpenAI({ baseURL: baseUrl, apiKey });
  return {
    async completeJson(system, user, schema) {
      const response = await client.chat.completions.create({
        model,
        temperature: 0,
        response_format: { type: "json_schema", json_schema: { ...schema, strict: true } },
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      });
      const content = response.choices[0]?.message.content;
      if (!content) throw new Error("LLM 응답에 JSON 텍스트가 없습니다.");
      return content;
    },
  };
}
