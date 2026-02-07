import { describe, expect, it } from "vitest";
import { LocalResearchProvider } from "./local-provider.js";

async function waitForCompletion(provider: LocalResearchProvider, jobId: string): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const status = await provider.getStatus(jobId);
    if (status.state === "completed") {
      return;
    }
    if (status.state === "failed") {
      throw new Error(status.error ?? "local provider failed");
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  }
  throw new Error("timed out waiting for local provider");
}

describe("local research provider", () => {
  it("executes job and exposes completed result", async () => {
    const provider = new LocalResearchProvider(undefined, undefined, async (config) => {
      const iterations = config.maxIterations ?? 1;
      return {
        title: "Mock Local Report",
        summary: "Mock summary",
        sections: Array.from({ length: iterations }).map((_, index) => ({
          heading: `Iteration ${index + 1}`,
          content: "Mock content",
          citations: [`local-pass-${index + 1}`],
        })),
        citations: Array.from({ length: iterations }).map((_, index) => ({
          id: `local-pass-${index + 1}`,
          title: `Iteration ${index + 1}`,
          url: `local://research/iteration-${index + 1}`,
          sourceKind: "web",
          provider: "local",
        })),
        generatedAt: new Date().toISOString(),
      };
    });
    const job = await provider.startResearch({
      query: "Agent strategy for deep research mode",
      maxIterations: 3,
    });

    await waitForCompletion(provider, job.jobId);

    const result = await provider.getResult(job.jobId);
    expect(result.provider).toBe("local");
    expect(result.report.sections.length).toBeGreaterThanOrEqual(3);
    expect(result.report.citations.length).toBeGreaterThanOrEqual(3);
  });
});
