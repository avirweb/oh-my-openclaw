import type {
  ResearchProviderConfig,
  ResearchProviderId,
  ResearchProvidersConfig,
} from "../types/research.js";
import type { ResearchProvider } from "./interface.js";
import { LocalResearchProvider } from "./local-provider.js";
import { StubResearchProvider } from "./stub-provider.js";

function getProviderConfig(
  providers: ResearchProvidersConfig | undefined,
  id: ResearchProviderId,
): ResearchProviderConfig | undefined {
  if (!providers) {
    return undefined;
  }
  return providers[id];
}

export function createResearchProvider(params: {
  id: ResearchProviderId;
  providers?: ResearchProvidersConfig;
  config?: unknown;
}): ResearchProvider {
  const config = getProviderConfig(params.providers, params.id);
  if (params.id === "local") {
    return new LocalResearchProvider(config, params.config);
  }
  return new StubResearchProvider(params.id, config);
}

export function resolveProviderPriority(
  providers: ResearchProvidersConfig | undefined,
): ResearchProviderId[] {
  const configured = providers?.priority?.filter(Boolean) ?? [];
  if (configured.length > 0) {
    return configured;
  }
  return ["local", "exa", "perplexity", "youcom", "xai"];
}
