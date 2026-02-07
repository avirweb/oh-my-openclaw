import type {
  ResearchJob,
  ResearchProviderConfig,
  ResearchProviderId,
  ResearchResult,
  ResearchRunConfig,
  ResearchSourceKind,
  ResearchStatus,
} from "../types/research.js";

export type ResearchProviderCapability = {
  sourceKinds: ResearchSourceKind[];
  supportsAsync: boolean;
  supportsCitations: boolean;
};

export interface ResearchProvider {
  readonly id: ResearchProviderId;
  readonly capability: ResearchProviderCapability;
  startResearch(config: ResearchRunConfig): Promise<ResearchJob>;
  getStatus(jobId: string): Promise<ResearchStatus>;
  getResult(jobId: string): Promise<ResearchResult>;
}

export type ResearchProviderFactoryContext = {
  config?: ResearchProviderConfig;
};

export type ResearchProviderFactory = (ctx: ResearchProviderFactoryContext) => ResearchProvider;
