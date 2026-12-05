import { GoogleGenAI } from "@google/genai";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "@/lib/constants";

let client: GoogleGenAI | null = null;

export function gemini() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return (client ??= new GoogleGenAI({ apiKey: key }));
}

export async function embed(text: string): Promise<number[] | null> {
  try {
    const res = await gemini().models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text.slice(0, 8000),
      config: { outputDimensionality: EMBEDDING_DIMENSIONS },
    });
    const values = res.embeddings?.[0]?.values;
    return values && values.length === EMBEDDING_DIMENSIONS ? values : null;
  } catch {
    return null;
  }
}

export async function generateTitle(prompt: string, model: string): Promise<string> {
  try {
    const res = await gemini().models.generateContent({
      model,
      contents: `Write a title of at most 5 words for a chat that starts with this message. Reply with the title only, no quotes.\n\n${prompt.slice(0, 600)}`,
    });
    const t = (res.text ?? "").trim().replace(/^["']|["']$/g, "");
    return t ? t.slice(0, 60) : prompt.slice(0, 40);
  } catch {
    return prompt.slice(0, 40);
  }
}
