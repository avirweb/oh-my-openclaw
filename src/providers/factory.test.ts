import { describe, expect, it } from "vitest";
import { createResearchProvider, resolveProviderPriority } from "./factory.js";

describe("advanced-agents provider factory", () => {
  it("creates providers for all configured ids", () => {
    const ids = ["local", "exa", "perplexity", "youcom", "xai"] as const;
    for (const id of ids) {
      const provider = createResearchProvider({ id, providers: {} });
      expect(provider.id).toBe(id);
      expect(provider.capability.supportsAsync).toBe(true);
    }
  });

  it("uses configured priority when provided", () => {
    const priority = resolveProviderPriority({
      priority: ["exa", "perplexity", "xai", "local"],
    });
    expect(priority).toEqual(["exa", "perplexity", "xai", "local"]);
  });

  it("falls back to default priority when unset", () => {
    const priority = resolveProviderPriority(undefined);
    expect(priority).toEqual(["local", "exa", "perplexity", "youcom", "xai"]);
  });
});
