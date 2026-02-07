import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

type OpenClawLikeConfig = {
  agents?: {
    defaults?: {
      workspace?: string;
      model?: {
        primary?: string;
      };
    };
  };
};

type RunEmbeddedPiAgentParams = {
  sessionId: string;
  sessionFile: string;
  workspaceDir: string;
  config?: unknown;
  prompt: string;
  timeoutMs: number;
  runId: string;
  provider?: string;
  model?: string;
  authProfileId?: string;
  authProfileIdSource?: "auto" | "user";
  disableTools?: boolean;
};

type EmbeddedPayload = {
  text?: string;
  isError?: boolean;
};

type RunEmbeddedPiAgentResult = {
  payloads?: EmbeddedPayload[];
};

type RunEmbeddedPiAgentFn = (params: RunEmbeddedPiAgentParams) => Promise<RunEmbeddedPiAgentResult>;

let cachedRunnerPromise: Promise<RunEmbeddedPiAgentFn> | null = null;

export type LocalAiRunnerInput = {
  prompt: string;
  timeoutMs: number;
  config?: unknown;
  provider?: string;
  model?: string;
  authProfileId?: string;
};

function isRunEmbeddedPiAgentFn(value: unknown): value is RunEmbeddedPiAgentFn {
  return typeof value === "function";
}

async function loadRunEmbeddedPiAgent(): Promise<RunEmbeddedPiAgentFn> {
  if (cachedRunnerPromise) {
    return cachedRunnerPromise;
  }

  cachedRunnerPromise = (async () => {
    try {
      const extensionApiModule = "openclaw/extensionAPI";
      const mod = await import(extensionApiModule);
      const maybeRunner = (mod as { runEmbeddedPiAgent?: unknown }).runEmbeddedPiAgent;
      if (isRunEmbeddedPiAgentFn(maybeRunner)) {
        return maybeRunner;
      }
    } catch {
      // fall through to local runtime candidates
    }

    const moduleCandidates = [
      path.resolve(process.cwd(), "src/agents/pi-embedded-runner.js"),
      path.resolve(process.cwd(), "dist/agents/pi-embedded-runner.js"),
    ];

    for (const filePath of moduleCandidates) {
      try {
        const mod = await import(pathToFileURL(filePath).href);
        const maybeRunner = (mod as { runEmbeddedPiAgent?: unknown }).runEmbeddedPiAgent;
        if (isRunEmbeddedPiAgentFn(maybeRunner)) {
          return maybeRunner;
        }
      } catch {
        // continue to next candidate
      }
    }

    throw new Error("Internal error: runEmbeddedPiAgent is unavailable");
  })();

  try {
    return await cachedRunnerPromise;
  } catch (error) {
    cachedRunnerPromise = null;
    throw error;
  }
}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (!match?.[1]) {
    return trimmed;
  }
  return match[1].trim();
}

function extractJsonCandidate(raw: string): string {
  const stripped = stripCodeFences(raw);
  try {
    JSON.parse(stripped);
    return stripped;
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return stripped.slice(start, end + 1);
    }
    throw new Error("LLM returned invalid JSON output");
  }
}

function collectText(payloads: EmbeddedPayload[] | undefined): string {
  return (payloads ?? [])
    .filter((payload) => !payload.isError && typeof payload.text === "string")
    .map((payload) => payload.text ?? "")
    .join("\n")
    .trim();
}

function resolveWorkspaceDir(config: unknown): string {
  const cfg = config as OpenClawLikeConfig | undefined;
  const fromConfig = cfg?.agents?.defaults?.workspace;
  return typeof fromConfig === "string" && fromConfig.trim().length > 0
    ? fromConfig
    : process.cwd();
}

export function resolvePrimaryModel(config: unknown): { provider?: string; model?: string } {
  const cfg = config as OpenClawLikeConfig | undefined;
  const raw = cfg?.agents?.defaults?.model?.primary;
  if (typeof raw !== "string") {
    return {};
  }
  const trimmed = raw.trim();
  if (!trimmed.includes("/")) {
    return {};
  }
  const slash = trimmed.indexOf("/");
  const provider = trimmed.slice(0, slash).trim();
  const model = trimmed.slice(slash + 1).trim();
  if (!provider || !model) {
    return {};
  }
  return { provider, model };
}

export async function runLocalAiJson<T>(input: LocalAiRunnerInput): Promise<T> {
  const runEmbeddedPiAgent = await loadRunEmbeddedPiAgent();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "openclaw-adv-research-"));
  try {
    const sessionId = `advanced-research-${Date.now()}`;
    const sessionFile = path.join(tempDir, "session.json");
    const result = await runEmbeddedPiAgent({
      sessionId,
      sessionFile,
      workspaceDir: resolveWorkspaceDir(input.config),
      config: input.config,
      prompt: input.prompt,
      timeoutMs: input.timeoutMs,
      runId: `${sessionId}-run`,
      provider: input.provider,
      model: input.model,
      authProfileId: input.authProfileId,
      authProfileIdSource: input.authProfileId ? "user" : "auto",
      disableTools: true,
    });
    const text = collectText(result.payloads);
    if (!text) {
      throw new Error("LLM returned empty output");
    }
    const jsonRaw = extractJsonCandidate(text);
    return JSON.parse(jsonRaw) as T;
  } finally {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup; do not override primary errors.
    }
  }
}
