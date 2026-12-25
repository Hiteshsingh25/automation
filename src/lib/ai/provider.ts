import OpenAI from "openai";
import type { BotConfig, Business, BusinessProfile, KnowledgeItem } from "@prisma/client";
import { getEnv, isUsingMockAI } from "@/lib/env";
import { buildBotSystemPrompt } from "@/lib/bot/prompt-builder";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AIGenerateInput {
  business: Pick<Business, "id" | "name">;
  profile: BusinessProfile | null;
  botConfig: BotConfig;
  customerMessage: string;
  history: ConversationTurn[];
  matchedKnowledge: KnowledgeItem[];
}

export interface AIGenerateResult {
  reply: string;
  provider: "openai" | "mock-demo";
  isMock: boolean;
  model: string;
  usedFallback: boolean;
}

export interface AIProvider {
  generateReply(input: AIGenerateInput): Promise<AIGenerateResult>;
}

const GREETING_PATTERN = /^(hi|hello|hey|good\s*(morning|afternoon|evening)|hola|namaste)\b[!.\s]*$/i;
const THANKS_PATTERN = /^(thanks|thank\s*you|thx|ty|ok|okay|great|awesome)\b[!.\s]*$/i;

export class MockAIProvider implements AIProvider {
  async generateReply(input: AIGenerateInput): Promise<AIGenerateResult> {
    const { botConfig, profile, customerMessage, matchedKnowledge } = input;
    const trimmed = customerMessage.trim();

    if (GREETING_PATTERN.test(trimmed)) {
      return {
        reply: `${botConfig.greetingMessage} [Demo Mock Mode]`,
        provider: "mock-demo",
        isMock: true,
        model: "mock-grounded-v1",
        usedFallback: false,
      };
    }

    if (THANKS_PATTERN.test(trimmed)) {
      return {
        reply: `You're welcome! Let me know if there's anything else I can help with for ${input.business.name}. [Demo Mock Mode]`,
        provider: "mock-demo",
        isMock: true,
        model: "mock-grounded-v1",
        usedFallback: false,
      };
    }

    if (matchedKnowledge.length > 0) {
      const top = matchedKnowledge[0];
      const secondary = matchedKnowledge[1];
      const lines = [`Based on our approved ${top.title.toLowerCase()} details: ${top.content}`];
      if (secondary) {
        lines.push(`Also relevant (${secondary.title}): ${secondary.content}`);
      }
      lines.push("[Demo Mock Mode — add OPENAI_API_KEY for full natural AI phrasing]");
      return {
        reply: lines.join("\n\n"),
        provider: "mock-demo",
        isMock: true,
        model: "mock-grounded-v1",
        usedFallback: false,
      };
    }

    const contactHint = profile?.humanSupportContact
      ? ` (${profile.humanSupportContact})`
      : "";

    return {
      reply: `${botConfig.fallbackMessage}${contactHint} [Demo Mock Mode]`,
      provider: "mock-demo",
      isMock: true,
      model: "mock-grounded-v1",
      usedFallback: true,
    };
  }
}

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model: string) {
    this.client = new OpenAI({ apiKey });
    this.model = model || "gpt-4o-mini";
  }

  async generateReply(input: AIGenerateInput): Promise<AIGenerateResult> {
    const systemPrompt = buildBotSystemPrompt({
      business: input.business,
      profile: input.profile,
      botConfig: input.botConfig,
      knowledgeItems: input.matchedKnowledge,
    });

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...input.history.slice(-8),
      { role: "user", content: input.customerMessage },
    ];

    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: 0.3,
      max_tokens: input.botConfig.maxResponseLength === "SHORT" ? 180 : 350,
    });

    const content = completion.choices[0]?.message?.content?.trim();
    if (!content) {
      return {
        reply: input.botConfig.fallbackMessage,
        provider: "openai",
        isMock: false,
        model: this.model,
        usedFallback: true,
      };
    }

    return {
      reply: content,
      provider: "openai",
      isMock: false,
      model: this.model,
      usedFallback: input.matchedKnowledge.length === 0,
    };
  }
}

export function getAIProvider(): AIProvider {
  const env = getEnv();
  if (isUsingMockAI()) {
    return new MockAIProvider();
  }
  return new OpenAIProvider(env.OPENAI_API_KEY, env.OPENAI_MODEL);
}
