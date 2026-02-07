import { describe, expect, it } from "vitest";
import { runLocalResearch } from "./local-engine.js";

describe("local research engine", () => {
  it("runs iterative planner/evaluator/synthesizer loop", async () => {
    const calls: string[] = [];
    const report = await runLocalResearch(
      {
        query: "Design a Telegram-native research assistant",
        maxIterations: 4,
      },
      {
        runJson: async <T>({ prompt }: { prompt: string }) => {
          calls.push(prompt);
          if (prompt.includes("research planner")) {
            return {
              title: "Local Research: Telegram assistant",
              focusQuestions: ["What architecture best supports iterative research?"],
              hypotheses: ["A multi-pass evaluator loop improves quality."],
            } as unknown as T;
          }
          if (prompt.includes("strict research evaluator")) {
            if (calls.filter((value) => value.includes("strict research evaluator")).length >= 2) {
              return { needsMore: false, reason: "Coverage is now sufficient." } as unknown as T;
            }
            return {
              needsMore: true,
              nextQuestion: "How should evidence and confidence be represented?",
              reason: "Need one more iteration for evidence policy.",
            } as unknown as T;
          }
          if (prompt.includes("research editor")) {
            return {
              summary: "Use a planner/evaluator/synthesizer loop with typed outputs.",
              conclusions: [
                "Keep an explicit iteration budget.",
                "Track confidence per iteration.",
              ],
            } as unknown as T;
          }
          return {
            heading: "Iteration analysis",
            findings: ["Loop improves coverage."],
            risks: ["Prompt drift if no evaluator."],
            nextSteps: ["Add schema validation."],
            confidence: "medium",
          } as unknown as T;
        },
      },
    );

    expect(report.title).toBe("Local Research: Telegram assistant");
    expect(report.summary).toContain("planner/evaluator/synthesizer");
    expect(report.sections.length).toBeGreaterThanOrEqual(3);
    expect(report.citations.length).toBeGreaterThanOrEqual(2);
  });

  it("fails fast for empty query", async () => {
    await expect(
      runLocalResearch(
        { query: "   " },
        {
          runJson: async <T>() => ({}) as T,
        },
      ),
    ).rejects.toThrow("Research query is required");
  });

  it("handles malformed evaluator payloads without crashing", async () => {
    const report = await runLocalResearch(
      {
        query: "Reliability of iterative agents",
        maxIterations: 2,
      },
      {
        runJson: async <T>({ prompt }: { prompt: string }) => {
          if (prompt.includes("research planner")) {
            return {
              title: "Robustness Report",
              focusQuestions: ["How do we avoid runtime crashes?"],
              hypotheses: [],
            } as unknown as T;
          }
          if (prompt.includes("strict research evaluator")) {
            return null as T;
          }
          if (prompt.includes("research editor")) {
            return {
              summary: "Coercion guards prevent malformed-model crashes.",
              conclusions: [],
            } as unknown as T;
          }
          return {
            heading: "Iteration",
            findings: ["Use safe object coercion."],
            risks: [],
            nextSteps: [],
            confidence: "medium",
          } as unknown as T;
        },
      },
    );

    expect(report.title).toBe("Robustness Report");
    expect(report.sections.length).toBeGreaterThanOrEqual(1);
  });
});
