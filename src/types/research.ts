export type ResearchProviderId = "local" | "exa" | "perplexity" | "youcom" | "xai";

export type ResearchSourceKind = "web" | "academic" | "code" | "news";

export type ResearchCitation = {
  id: string;
  title: string;
  url: string;
  sourceKind: ResearchSourceKind;
  provider: ResearchProviderId;
  publishedAt?: string;
  author?: string;
};

export type ResearchSection = {
  heading: string;
  content: string;
  citations: string[];
};

export type ResearchReport = {
  title: string;
  summary: string;
  sections: ResearchSection[];
  citations: ResearchCitation[];
  generatedAt: string;
};

export type ResearchRunConfig = {
  query: string;
  maxIterations?: number;
  preferredSources?: ResearchSourceKind[];
  timeoutMs?: number;
};

export type ResearchJob = {
  jobId: string;
  provider: ResearchProviderId;
  acceptedAt: string;
};

export type ResearchStatus = {
  jobId: string;
  provider: ResearchProviderId;
  state: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress?: number;
  updatedAt: string;
  error?: string;
};

export type ResearchResult = {
  jobId: string;
  provider: ResearchProviderId;
  report: ResearchReport;
  raw?: Record<string, unknown>;
};

export type ProviderAuthConfig = {
  provider?: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  authProfileId?: string;
};

export type ResearchProviderConfig = {
  enabled?: boolean;
  auth?: ProviderAuthConfig;
};

export type ResearchProvidersConfig = {
  priority?: ResearchProviderId[];
  local?: ResearchProviderConfig;
  exa?: ResearchProviderConfig;
  perplexity?: ResearchProviderConfig;
  youcom?: ResearchProviderConfig;
  xai?: ResearchProviderConfig;
};
