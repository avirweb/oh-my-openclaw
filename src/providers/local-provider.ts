import { randomUUID } from "node:crypto";
import type {
  ResearchJob,
  ResearchProviderConfig,
  ResearchResult,
  ResearchRunConfig,
  ResearchStatus,
} from "../types/research.js";
import type { ResearchProvider, ResearchProviderCapability } from "./interface.js";
import { runLocalResearch } from "../research/local-engine.js";

type LocalJobState = {
  status: ResearchStatus;
  result?: ResearchResult;
};

const MAX_STORED_JOBS = 200;

function nowIso(): string {
  return new Date().toISOString();
}

export class LocalResearchProvider implements ResearchProvider {
  readonly id = "local" as const;

  readonly capability: ResearchProviderCapability = {
    sourceKinds: ["web", "code", "news", "academic"],
    supportsAsync: true,
    supportsCitations: true,
  };

  readonly #jobs = new Map<string, LocalJobState>();

  readonly #providerConfig?: ResearchProviderConfig;
  readonly #openclawConfig?: unknown;
  readonly #engine: typeof runLocalResearch;

  constructor(
    config?: ResearchProviderConfig,
    openclawConfig?: unknown,
    engine?: typeof runLocalResearch,
  ) {
    this.#providerConfig = config;
    this.#openclawConfig = openclawConfig;
    this.#engine = engine ?? runLocalResearch;
  }

  async startResearch(config: ResearchRunConfig): Promise<ResearchJob> {
    const jobId = `local-${randomUUID()}`;
    this.#pruneIfNeeded();
    this.#jobs.set(jobId, {
      status: {
        jobId,
        provider: this.id,
        state: "queued",
        progress: 0,
        updatedAt: nowIso(),
      },
    });

    queueMicrotask(() => {
      void this.#runJob(jobId, config).catch((error) => {
        const message = error instanceof Error ? error.message : "Unknown local research error";
        this.#setStatus(jobId, {
          state: "failed",
          progress: 100,
          error: message,
          updatedAt: nowIso(),
        });
      });
    });

    return {
      jobId,
      provider: this.id,
      acceptedAt: nowIso(),
    };
  }

  async getStatus(jobId: string): Promise<ResearchStatus> {
    const state = this.#jobs.get(jobId);
    if (!state) {
      throw new Error(`Unknown local research job: ${jobId}`);
    }
    return state.status;
  }

  async getResult(jobId: string): Promise<ResearchResult> {
    const state = this.#jobs.get(jobId);
    if (!state) {
      throw new Error(`Unknown local research job: ${jobId}`);
    }
    if (state.status.state !== "completed" || !state.result) {
      throw new Error(`Result not available for local research job: ${jobId}`);
    }
    return state.result;
  }

  #setStatus(jobId: string, partial: Omit<ResearchStatus, "jobId" | "provider">): void {
    const state = this.#jobs.get(jobId);
    if (!state) {
      return;
    }
    state.status = {
      ...state.status,
      ...partial,
      jobId,
      provider: this.id,
      updatedAt: nowIso(),
    };
  }

  async #runJob(jobId: string, config: ResearchRunConfig): Promise<void> {
    this.#setStatus(jobId, { state: "running", progress: 10, updatedAt: nowIso() });
    try {
      const report = await this.#engine(config, {
        config: this.#openclawConfig,
        provider: this.#providerConfig?.auth?.provider,
        model: this.#providerConfig?.auth?.model,
        authProfileId: this.#providerConfig?.auth?.authProfileId,
      });
      this.#setStatus(jobId, { state: "running", progress: 85, updatedAt: nowIso() });
      const result: ResearchResult = {
        jobId,
        provider: this.id,
        report,
        raw: {
          mode: "local-llm-iterative",
          maxIterations: config.maxIterations,
        },
      };
      const state = this.#jobs.get(jobId);
      if (state) {
        state.result = result;
      }
      this.#setStatus(jobId, { state: "completed", progress: 100, updatedAt: nowIso() });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown local research error";
      this.#setStatus(jobId, {
        state: "failed",
        progress: 100,
        error: message,
        updatedAt: nowIso(),
      });
    }
  }

  #pruneIfNeeded(): void {
    if (this.#jobs.size < MAX_STORED_JOBS) {
      return;
    }

    for (const [jobId, jobState] of this.#jobs.entries()) {
      if (
        jobState.status.state === "completed" ||
        jobState.status.state === "failed" ||
        jobState.status.state === "cancelled"
      ) {
        this.#jobs.delete(jobId);
      }
      if (this.#jobs.size < MAX_STORED_JOBS) {
        return;
      }
    }

    const firstKey = this.#jobs.keys().next().value;
    if (typeof firstKey === "string") {
      this.#jobs.delete(firstKey);
    }
  }
}
