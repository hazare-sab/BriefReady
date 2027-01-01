export type Notice = { name: string; terms: string; link: string };
export type Provider = {
  notice: Notice;
  apiKey: string;
  // Tried in order when a model is overloaded.
  models: string[];
  baseURL?: string;
};

/** Pick the AI service from the key that is set. Gemini wins if both are. */
export function chooseProvider(
  env: Record<string, string | undefined>,
): Provider | undefined {
  const gemini = env.GEMINI_API_KEY?.trim();
  const openai = env.OPENAI_API_KEY?.trim();
  const model = env.AI_MODEL?.trim();
  if (gemini)
    return {
      apiKey: gemini,
      models: model
        ? [model]
        : [
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.8-flash",
          ],
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      notice: {
        name: "Google’s Gemini API",
        // Free keys have weaker privacy terms, so assume free unless told otherwise.
        terms:
          env.GEMINI_PAID === "true"
            ? "Google does not use it to improve its products, and logs it for a limited time to detect misuse."
            : "This site uses the free plan: Google may use the text to improve its products, and human reviewers may read it. Do not send confidential or personal information.",
        link: "https://ai.google.dev/gemini-api/terms",
      },
    };
  if (openai)
    return {
      apiKey: openai,
      models: [model || "gpt-6-luna"],
      notice: {
        name: "OpenAI’s API",
        terms:
          "OpenAI does not train on it by default and keeps it for up to 30 days to detect misuse, or longer where the law or safety requires.",
        link: "https://platform.openai.com/docs/guides/your-data",
      },
    };
}
