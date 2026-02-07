import { describe, expect, it } from "vitest";
import { ADVANCED_AGENT_MODES, getAdvancedAgentMode } from "./modes.js";

describe("advanced-agents mode definitions", () => {
  it("defines all required modes", () => {
    expect(Object.keys(ADVANCED_AGENT_MODES).sort()).toEqual([
      "atlas",
      "explore",
      "hephaestus",
      "librarian",
      "oracle",
      "planner",
      "prometheus",
      "sisyphus",
    ]);
  });

  it("keeps oracle mode read-only", () => {
    const oracle = getAdvancedAgentMode("oracle");
    expect(oracle.toolPolicy.denyTools).toContain("write");
    expect(oracle.toolPolicy.denyTools).toContain("edit");
    expect(oracle.toolPolicy.denyTools).toContain("apply_patch");
  });

  it("provides non-empty prompt and label for each mode", () => {
    for (const mode of Object.values(ADVANCED_AGENT_MODES)) {
      expect(mode.label.length).toBeGreaterThan(0);
      expect(mode.systemPrompt.length).toBeGreaterThan(0);
    }
  });
});
