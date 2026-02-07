import { describe, expect, it, vi } from "vitest";
import { handleAtlasCommand } from "./atlas.js";
import { handleExploreCommand } from "./explore.js";
import { handleHephaestusCommand } from "./hephaestus.js";
import { handleLibrarianCommand } from "./librarian.js";
import { handleOracleCommand } from "./oracle.js";
import { handlePrometheusCommand } from "./prometheus.js";
import { handleResearchCommand } from "./research.js";
import { handleSisyphusCommand } from "./sisyphus.js";
import { handleSteerCommand } from "./steer.js";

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
    expect(result.text).toContain("Profile: Oracle (read-only)");
  });

  it("returns scaffolded explore response", async () => {
    const result = await handleExploreCommand(buildCtx("find routing flow"));
    expect(result.text).toContain("Mode: explore");
  });

  it("returns scaffolded librarian response", async () => {
    const result = await handleLibrarianCommand(buildCtx("find docs"));
    expect(result.text).toContain("Mode: librarian");
  });

  it("returns mode-steered hephaestus response", async () => {
    const result = await handleHephaestusCommand(buildCtx("implement task end-to-end"));
    expect(result.text).toContain("Mode: hephaestus");
    expect(result.text).toContain("Profile: Hephaestus (execution)");
  });

  it("returns mode-steered prometheus response", async () => {
    const result = await handlePrometheusCommand(buildCtx("plan a migration"));
    expect(result.text).toContain("Mode: prometheus");
    expect(result.text).toContain("Profile: Prometheus (read-only)");
  });

  it("returns mode-steered sisyphus response", async () => {
    const result = await handleSisyphusCommand(buildCtx("complete this feature"));
    expect(result.text).toContain("Mode: sisyphus");
    expect(result.text).toContain("Profile: Sisyphus (execution)");
  });

  it("returns mode-steered atlas response", async () => {
    const result = await handleAtlasCommand(buildCtx("map architecture"));
    expect(result.text).toContain("Mode: atlas");
    expect(result.text).toContain("Profile: Atlas (read-only)");
  });

  it("detects steering directives and recommends a mode", async () => {
    const result = await handleSteerCommand(
      buildCtx("ulw analyze root cause and build a dependency map and ownership map"),
    );
    expect(result.text).toContain("Detected directives: ultrawork, analyze");
    expect(result.text).toContain("Recommended mode: oracle");
  });
});
