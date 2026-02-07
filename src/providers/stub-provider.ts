import type {
  ResearchJob,
  ResearchProviderConfig,
  ResearchProviderId,
  ResearchResult,
  ResearchRunConfig,
  ResearchStatus,
} from "../types/research.js";
import type { ResearchProvider, ResearchProviderCapability } from "./interface.js";

function nowIso() {
  return new Date().toISOString();
}

export class StubResearchProvider implements ResearchProvider {
  readonly capability: ResearchProviderCapability;

  constructor(
    readonly id: ResearchProviderId,
    _config?: ResearchProviderConfig,
  ) {
    this.capability = {
      sourceKinds: ["web"],
      supportsAsync: true,
      supportsCitations: true,
    };
  }

  async startResearch(_config: ResearchRunConfig): Promise<ResearchJob> {
    return {
      jobId: `${this.id}-${Date.now()}`,
      provider: this.id,
      acceptedAt: nowIso(),
    };
  }

  async getStatus(jobId: string): Promise<ResearchStatus> {
    return {
      jobId,
      provider: this.id,
      state: "failed",
      updatedAt: nowIso(),
      error: `${this.id} provider is scaffolded but not implemented yet`,
    };
  }

  async getResult(jobId: string): Promise<ResearchResult> {
    throw new Error(`No result available for ${jobId}: ${this.id} provider not implemented`);
  }
}
