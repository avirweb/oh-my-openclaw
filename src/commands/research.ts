import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import type { ResearchProvidersConfig, ResearchResult } from "../types/research.js";
import { createResearchProvider, resolveProviderPriority } from "../providers/factory.js";
import { formatMissingArgsUsage } from "./shared.js";

const INITIAL_POLL_INTERVAL_MS = 250;
const MAX_POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 180;

type AdvancedAgentConfigShape = {
  providers?: ResearchProvidersConfig;
};

function resolveAdvancedConfig(config: unknown): AdvancedAgentConfigShape {
  if (!config || typeof config !== "object") {
    return {};
  }
  const record = config as Record<string, unknown>;
  const fromRoot = record["advancedAgents"];
  if (fromRoot && typeof fromRoot === "object") {
    return fromRoot as AdvancedAgentConfigShape;
  }
  return record as AdvancedAgentConfigShape;
}

function formatResearchResult(result: ResearchResult): PluginCommandResult {
  const sectionHeadings = result.report.sections
    .map((section) => `- ${section.heading}`)
    .join("\n");
  const citationCount = result.report.citations.length;
  return {
    text: [
      `Research report (${result.provider})`,
      result.report.title,
      result.report.summary,
      `Sections:\n${sectionHeadings}`,
      `Citations: ${citationCount}`,
    ].join("\n\n"),
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function nextPollInterval(currentMs: number): number {
  return Math.min(MAX_POLL_INTERVAL_MS, Math.floor(currentMs * 1.5));
}

async function executeProviderQuery(params: {
  query: string;
  providerConfig?: ResearchProvidersConfig;
  config?: unknown;
}): Promise<ResearchResult> {
  const ids = resolveProviderPriority(params.providerConfig);
  const errors: string[] = [];

  for (const id of ids) {
    const provider = createResearchProvider({
      id,
      providers: params.providerConfig,
      config: params.config,
    });
    try {
      const job = await provider.startResearch({ query: params.query });
      let pollMs = INITIAL_POLL_INTERVAL_MS;
      for (let attempt = 0; attempt < MAX_POLLS; attempt += 1) {
        const status = await provider.getStatus(job.jobId);
        if (status.state === "completed") {
          return provider.getResult(job.jobId);
        }
        if (status.state === "failed" || status.state === "cancelled") {
          const detail = status.error ?? "provider returned failed status";
          throw new Error(detail);
        }
        await delay(pollMs);
        pollMs = nextPollInterval(pollMs);
      }
      throw new Error("research timed out while waiting for provider completion");
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown provider error";
      errors.push(`${id}: ${message}`);
    }
  }

  throw new Error(`Unable to complete research query. ${errors.join(" | ")}`);
}

export async function handleResearchCommand(
  ctx: PluginCommandContext,
): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("research", "<topic>");
  }
  const advancedConfig = resolveAdvancedConfig(ctx.config);
  try {
    const result = await executeProviderQuery({
      query,
      providerConfig: advancedConfig.providers,
      config: ctx.config,
    });
    return formatResearchResult(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return {
      text: ["Research failed.", `Query: ${query}`, `Reason: ${message}`].join("\n"),
    };
  }
}
