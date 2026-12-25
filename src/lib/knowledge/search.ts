import type { KnowledgeItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ScoredKnowledgeItem {
  item: KnowledgeItem;
  score: number;
}

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "do", "does", "did",
  "have", "has", "had", "can", "could", "would", "should", "what", "when",
  "where", "which", "who", "how", "i", "me", "my", "you", "your", "we",
  "our", "it", "this", "that", "to", "for", "of", "in", "on", "at", "with",
  "and", "or", "if", "hi", "hello", "hey", "please", "thanks", "thank",
]);

export function tokenizeQuery(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

export function scoreKnowledgeItems(
  items: KnowledgeItem[],
  query: string,
  limit = 4
): ScoredKnowledgeItem[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];

  const scored: ScoredKnowledgeItem[] = [];
  const lowerQuery = query.toLowerCase();

  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const contentLower = item.content.toLowerCase();
    const keywordsLower = item.keywords.map((k) => k.toLowerCase());

    let score = 0;
    if (titleLower.includes(lowerQuery.trim())) score += 8;

    for (const token of tokens) {
      if (titleLower.includes(token)) score += 4;
      if (keywordsLower.some((k) => k.includes(token) || token.includes(k))) score += 3;
      if (contentLower.includes(token)) score += 2;
      // Basic fuzzy prefix match for common typos/plurals (min 4 chars)
      if (token.length >= 4) {
        const prefix = token.slice(0, 4);
        if (
          titleLower.includes(prefix) ||
          keywordsLower.some((k) => k.startsWith(prefix)) ||
          contentLower.includes(prefix)
        ) {
          score += 0.75;
        }
      }
    }

    if (score >= 2) {
      scored.push({ item, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Retrieves active knowledge items strictly scoped to the given businessId.
 */
export async function searchBusinessKnowledge(params: {
  businessId: string;
  query: string;
  limit?: number;
}): Promise<ScoredKnowledgeItem[]> {
  const items = await prisma.knowledgeItem.findMany({
    where: {
      businessId: params.businessId,
      status: "ACTIVE",
    },
    orderBy: { updatedAt: "desc" },
  });

  return scoreKnowledgeItems(items, params.query, params.limit ?? 4);
}
