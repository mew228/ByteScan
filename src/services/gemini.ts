import { GoogleGenAI, Type } from "@google/genai";
import OpenAI from "openai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const getOpenAI = () => new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY, 
  dangerouslyAllowBrowser: true 
});

const MODEL = "gemini-2.5-flash";
const OPENAI_MODEL = "gpt-4o-mini";

export interface Entity {
  name: string;
  value: string;
  description: string;
}

export interface EnrichedEntity extends Entity {
  context: string;
  importance: "normal" | "high";
}

const MAX_CHARS = 200000; // Total limit across all ingested files

function isExhausted(error: any): boolean {
  if (!error) return false;
  const msg = (error.message || "").toLowerCase();
  return (
    error.status === 429 ||
    error.status === 400 ||
    msg.includes("429") ||
    msg.includes("400") ||
    msg.includes("quota") ||
    msg.includes("exhausted") ||
    msg.includes("expired") ||
    msg.includes("api_key_invalid") ||
    msg.includes("renew")
  );
}

export async function extractContent(inputs: File[] | string): Promise<string> {
  const parts: any[] = [];
  let isTextOnly = true;

  if (typeof inputs === "string") {
    const text = inputs.slice(0, MAX_CHARS);
    parts.push({ text: `[Raw Text Input]\n${text}` });
  } else {
    // Distribute quota across files to prevent hitting maximum limits
    const MAX_CHARS_PER_FILE = Math.floor(MAX_CHARS / Math.max(1, inputs.length));

    for (let i = 0; i < inputs.length; i++) {
      const file = inputs[i];
      const name = file.name.toLowerCase();
      const isTextFile = file.type.startsWith('text/') || file.type === 'application/json' || name.endsWith('.csv') || name.endsWith('.txt') || name.endsWith('.md');
      
      if (isTextFile) {
        const textData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsText(file);
        });
        
        const chunk = textData.slice(0, MAX_CHARS_PER_FILE);
        parts.push({ text: `\n--- [Document ${i + 1}: ${file.name}] ---\n${chunk}\n` });
      } else {
        isTextOnly = false;
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        
        let mimeType = file.type || "application/octet-stream";
        if (name.endsWith('.pdf')) {
          mimeType = "application/pdf";
        }
        
        parts.push({ text: `\n--- [Document ${i + 1}: ${file.name} (Media)] ---\n` });
        parts.push({ inlineData: { data: base64Data, mimeType: mimeType } });
      }
    }
  }

  const ai = getAI();
  try {
    // Add primary instruction to start of parts array
    const queryParts = [
      { text: "Extract all text, tabular data, code, or structural information from the provided files exactly as they appear. Do not summarize, just extract the raw content across these documents." },
      ...parts
    ];

    const response = await Promise.race([
      ai.models.generateContent({
        model: MODEL,
        contents: { parts: queryParts }
      }),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error("Extraction timed out after 120 seconds. The multi-file payload might be too complex.")), 120000)
      )
    ]);
    return response.text || "";

  } catch (e: any) {
    if (isExhausted(e)) {
      console.warn("Gemini quota exhausted. Falling back to OpenAI (extractContent)...");
      const openai = getOpenAI();
      
      if (isTextOnly) {
        const textPayload = parts.map(p => p.text).join('\n');
        const oaiRes = await openai.chat.completions.create({
          model: OPENAI_MODEL,
          messages: [{ role: "user", content: "Extract all text exactly as they appear across the documents. Do not summarize.\n\n" + textPayload }]
        });
        return oaiRes.choices[0].message.content || "";
      } else {
        return "File extraction natively via OpenAI failover is only supported seamlessly for pure text payload batches right now. Please provide raw text to cross-reference.";
      }
    }
    throw e;
  }
}

function stripMarkdown(text: string): string {
  return text.replace(/```json\n?|```/g, "").trim();
}

export async function parseEntities(text: string): Promise<Entity[]> {
  if (!text.trim()) return [];
  const ai = getAI();
  const sampleText = text.slice(0, 50000);
  
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: MODEL,
        contents: `Analyze the following cross-document textual extraction and extract a structured list of up to 20 of the most vital data points, metrics, or key entities. If multiple documents share entities, merge them or highlight their correlation.\n\nText:\n${sampleText}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: "Name of the entity or metric" },
                value: { type: Type.STRING, description: "Value of the entity or metric" },
                description: { type: Type.STRING, description: "Brief description of what this is, including cross-document context if applicable." },
              },
              required: ["name", "value", "description"],
            },
          },
        },
      }),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error("Parsing timed out after 30 seconds.")), 30000)
      )
    ]);
    return JSON.parse(stripMarkdown(response.text || "[]"));

  } catch (e: any) {
    if (isExhausted(e)) {
      console.warn("Gemini quota exhausted. Falling back to OpenAI (parseEntities)...");
      try {
        const openai = getOpenAI();
        const oaiRes = await openai.chat.completions.create({
          model: OPENAI_MODEL,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: 'You extract the 20 most vital data points from raw text, looking for cross-document correlations. Output strictly adhering to schema: { "entities": [ { "name": string, "value": string, "description": string } ] }' },
            { role: "user", content: sampleText }
          ]
        });
        const parsed = JSON.parse(stripMarkdown(oaiRes.choices[0].message.content || "{}"));
        return parsed.entities || [];
      } catch (oaiErr) {
        console.error("OpenAI failover failed to parse entities", oaiErr);
        return [];
      }
    }
    console.error("Failed to parse entities", e);
    return [];
  }
}

export async function enrichEntities(entities: Entity[]): Promise<EnrichedEntity[]> {
  if (!entities || entities.length === 0) return [];
  const ai = getAI();
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Enrich the following list of entities with real-world context using Google Search. Determine if each item is of 'normal' or 'high' importance based on its typical impact or correlation significance across datasets. Return the results as a valid JSON array of objects with the following fields: name, value, description, context, importance.\n\nEntities:\n${JSON.stringify(entities, null, 2)}`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return JSON.parse(stripMarkdown(response.text || "[]"));

  } catch (e: any) {
    if (isExhausted(e)) {
      console.warn("Gemini quota exhausted. Falling back to OpenAI (enrichEntities)...");
      try {
        const openai = getOpenAI();
        const oaiRes = await openai.chat.completions.create({
          model: OPENAI_MODEL,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: 'Enrich entities with real-world context using your reliable base knowledge. Mark importance as "normal" or "high". Output JSON strictly adhering to schema: { "entities": [ { "name": string, "value": string, "description": string, "context": string, "importance": "normal" | "high" } ] }' },
            { role: "user", content: JSON.stringify(entities, null, 2) }
          ]
        });
        const parsed = JSON.parse(stripMarkdown(oaiRes.choices[0].message.content || "{}"));
        return parsed.entities || [];
      } catch (oaiErr) {
        console.error("OpenAI failover failed enriching entities", oaiErr);
        return entities.map(ent => ({ ...ent, context: "Context unavailable", importance: "normal" }));
      }
    }
    console.error("Failed to enrich entities", e);
    return entities.map(ent => ({ ...ent, context: "Context unavailable", importance: "normal" }));
  }
}

export async function generateSummary(text: string, enrichedEntities: EnrichedEntity[]): Promise<string> {
  if (!text.trim() && enrichedEntities.length === 0) return "No data provided.";
  const ai = getAI();
  
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Generate a clear, structured executive summary of the datasets, synthesizing cross-document data, highlighting hidden correlations, overlapping metrics, or systemic contradictions. Use Markdown formatting.\n\nOriginal Text Extracts:\n${text}\n\nKey Entities:\n${JSON.stringify(enrichedEntities, null, 2)}`,
      config: {
        systemInstruction: "You are an expert data analyst mapping multiple data sources. Provide a concise, professional executive summary in Markdown. Focus on the 'high' importance entities and specific cross-document insights.",
      },
    });
    return response.text || "";

  } catch (e: any) {
    if (isExhausted(e)) {
      console.warn("Gemini quota exhausted. Falling back to OpenAI (generateSummary)...");
      try {
        const openai = getOpenAI();
        const oaiRes = await openai.chat.completions.create({
          model: OPENAI_MODEL,
          messages: [
            { role: "system", content: "You are an expert data analyst mapping multiple sources. Provide a concise, professional executive summary in Markdown. Focus on 'high' importance entities and cross-document correlations." },
            { role: "user", content: `Original Text Extracts:\n${text}\n\nKey Entities:\n${JSON.stringify(enrichedEntities, null, 2)}` }
          ]
        });
        return oaiRes.choices[0].message.content || "";
      } catch (oaiErr) {
        return "Failover Error generating summary.";
      }
    }
    return "";
  }
}

// Any typing bypasses component strictness to cleanly substitute Gemini behavior
export function createChatSession(text: string, summary: string): any {
  const systemInstruction = `You are an embedded AI assistant for ByteScan tracking multiple documents. Answer questions about the user's uploaded files based on the following context and actively reference multi-file insights.\n\nFile Content:\n${text}\n\nExecutive Summary:\n${summary}`;

  let geminiChat: any = null;
  try {
    geminiChat = getAI().chats.create({
      model: MODEL,
      config: { systemInstruction },
    });
  } catch (e) {
    // Will gracefully fallback on first sendMessage
  }

  const openaiHistory: any[] = [{ role: 'system', content: systemInstruction }];

  return {
    sendMessage: async ({ message }: { message: string }) => {
      try {
        if (!geminiChat) throw new Error("Gemini Chat Initialization Failed / 429");
        const res = await geminiChat.sendMessage({ message });
        return { text: res.text };
      } catch (e: any) {
        if (isExhausted(e) || !geminiChat) {
          console.warn("Gemini Chat quota exhausted or uninitialized. Answering via OpenAI...");
          geminiChat = null; // Lock to OpenAI purely
          
          const openai = getOpenAI();
          openaiHistory.push({ role: 'user', content: message });
          
          const oaiRes = await openai.chat.completions.create({
            model: OPENAI_MODEL,
            messages: openaiHistory
          });
          
          const reply = oaiRes.choices[0].message.content || "";
          openaiHistory.push({ role: 'assistant', content: reply });
          return { text: reply };
        }
        throw e;
      }
    }
  };
}
