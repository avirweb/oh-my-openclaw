import { describe, expect, it, vi } from "vitest";
import { handleExploreCommand } from "./explore.js";
import { handleLibrarianCommand } from "./librarian.js";
import { handleOracleCommand } from "./oracle.js";
import { handleResearchCommand } from "./research.js";

vi.mock("../providers/factory.js", () => {
  return {
    resolveProviderPriority: () => ["local"],
    createResearchProvider: () => ({
      id: "local",
      capability: {
        sourceKinds: ["web"],
        supportsAsync: true,
        supportsCitations: true,
      },
      startResearch: async () => ({
        jobId: "local-test-job",
        provider: "local",
        acceptedAt: new Date().toISOString(),
      }),
      getStatus: async () => ({
        jobId: "local-test-job",
        provider: "local",
        state: "completed",
        updatedAt: new Date().toISOString(),
      }),
      getResult: async () => ({
        jobId: "local-test-job",
        provider: "local",
        report: {
          title: "Mock Report",
          summary: "Mock Summary",
          sections: [{ heading: "Iteration 1", content: "Mock", citations: ["c1"] }],
          citations: [
            {
              id: "c1",
              title: "Mock Citation",
              url: "local://research/mock",
              sourceKind: "web",
              provider: "local",
            },
          ],
          generatedAt: new Date().toISOString(),
        },
      }),
    }),
  };
});

function buildCtx(args?: string) {
  return {
    senderId: "123",
    channel: "telegram",
    isAuthorizedSender: true,
    args,
    commandBody: args ? `/x ${args}` : "/x",
    config: {},
  };
}

describe("advanced-agents command handlers", () => {
  it("returns usage for missing args", async () => {
    const result = await handleResearchCommand(buildCtx());
    expect(result.text).toContain("Usage: /research");
  });

  it("runs local research by default", async () => {
    const result = await handleResearchCommand(buildCtx("deep research orchestration patterns"));
    expect(result.text).toContain("Research report (local)");
    expect(result.text).toContain("Sections:");
  });

  it("returns scaffolded oracle response", async () => {
    const result = await handleOracleCommand(buildCtx("explain this architecture"));
    expect(result.text).toContain("Mode: oracle");
  });

  it("returns scaffolded explore response", async () => {
    const result = await handleExploreCommand(buildCtx("find routing flow"));
    expect(result.text).toContain("Mode: explore");
  });

  it("returns scaffolded librarian response", async () => {
    const result = await handleLibrarianCommand(buildCtx("find docs"));
    expect(result.text).toContain("Mode: librarian");
  });
});
