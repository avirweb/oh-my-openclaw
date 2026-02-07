import type {
  ResearchCitation,
  ResearchReport,
  ResearchRunConfig,
  ResearchSection,
} from "../types/research.js";
import { resolvePrimaryModel, runLocalAiJson, type LocalAiRunnerInput } from "./local-ai.js";

const DEFAULT_ITERATIONS = 3;
const MAX_ITERATIONS = 6;
const DEFAULT_TIMEOUT_MS = 90_000;

type LocalResearchEngineOptions = {
  runJson?: <T>(input: LocalAiRunnerInput) => Promise<T>;
  config?: unknown;
  provider?: string;
  model?: string;
  authProfileId?: string;
};

type PlannerResult = {
  title: string;
  focusQuestions: string[];
  hypotheses: string[];
};

type IterationResult = {
  heading: string;
  findings: string[];
  risks: string[];
  nextSteps: string[];
  confidence: "low" | "medium" | "high";
};

type EvaluatorResult = {
  needsMore: boolean;
  nextQuestion?: string;
  reason: string;
};

type SynthesisResult = {
  summary: string;
  conclusions: string[];
};

function toRecord(data: unknown): Record<string, unknown> {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {};
  }
  return data as Record<string, unknown>;
}

function resolveIterations(config: ResearchRunConfig): number {
  const requested = config.maxIterations ?? DEFAULT_ITERATIONS;
  return Math.min(Math.max(requested, 1), MAX_ITERATIONS);
}

function resolveTimeout(config: ResearchRunConfig): number {
  if (!config.timeoutMs || config.timeoutMs < 1000) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.min(config.timeoutMs, 180_000);
}

function buildCitation(iteration: number, title: string): ResearchCitation {
  return {
    id: `local-pass-${iteration}`,
    title,
    url: `local://research/iteration-${iteration}`,
    sourceKind: "web",
    provider: "local",
    publishedAt: new Date().toISOString(),
    author: "advanced-agents/local-llm",
  };
}

function toSection(iteration: number, result: IterationResult): ResearchSection {
  return {
    heading: result.heading || `Iteration ${iteration}`,
    content: [
      `Findings: ${result.findings.join("; ") || "No findings reported."}`,
      `Risks: ${result.risks.join("; ") || "No risks reported."}`,
      `Next steps: ${result.nextSteps.join("; ") || "No follow-up required."}`,
      `Confidence: ${result.confidence}`,
    ].join("\n"),
    citations: [`local-pass-${iteration}`],
  };
}

function normalizeQuestion(input: string | undefined, fallback: string): string {
  const trimmed = input?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function parseArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0)
    .slice(0, 8);
}

function coercePlannerResult(data: unknown, query: string): PlannerResult {
  const record = toRecord(data);
  const title = typeof record.title === "string" ? record.title.trim() : `Local Research: ${query}`;
  const focusQuestions = parseArray(record.focusQuestions);
  const hypotheses = parseArray(record.hypotheses);
  return {
    title,
    focusQuestions: focusQuestions.length > 0 ? focusQuestions : [query],
    hypotheses,
  };
}

function coerceIterationResult(data: unknown, fallbackHeading: string): IterationResult {
  const record = toRecord(data);
  const confidenceRaw = typeof record.confidence === "string" ? record.confidence : "medium";
  const confidence = confidenceRaw === "low" || confidenceRaw === "high" ? confidenceRaw : "medium";
  return {
    heading: typeof record.heading === "string" ? record.heading.trim() : fallbackHeading,
    findings: parseArray(record.findings),
    risks: parseArray(record.risks),
    nextSteps: parseArray(record.nextSteps),
    confidence,
  };
}

function coerceEvaluatorResult(data: unknown): EvaluatorResult {
  const record = toRecord(data);
  const needsMore = Boolean(record.needsMore);
  const nextQuestion =
    typeof record.nextQuestion === "string" ? record.nextQuestion.trim() : undefined;
  const reason =
    typeof record.reason === "string" && record.reason.trim()
      ? record.reason
      : "No reason supplied.";
  return {
    needsMore,
    nextQuestion,
    reason,
  };
}

function coerceSynthesisResult(data: unknown, fallback: string): SynthesisResult {
  const record = toRecord(data);
  const summary =
    typeof record.summary === "string" && record.summary.trim() ? record.summary : fallback;
  const conclusions = parseArray(record.conclusions);
  return { summary, conclusions };
}

function plannerPrompt(query: string): string {
  return [
    "You are a research planner.",
    "Return JSON only.",
    "Schema: { title: string, focusQuestions: string[], hypotheses: string[] }",
    `Topic: ${query}`,
  ].join("\n");
}

function iterationPrompt(params: {
  topic: string;
  question: string;
  hypotheses: string[];
  prior: IterationResult[];
  iteration: number;
}): string {
  const priorNotes = params.prior
    .map((entry, index) => `${index + 1}. ${entry.heading} | findings=${entry.findings.join("; ")}`)
    .join("\n");
  return [
    "You are a senior research analyst.",
    "Return JSON only.",
    "Schema: { heading: string, findings: string[], risks: string[], nextSteps: string[], confidence: 'low'|'medium'|'high' }",
    `Iteration: ${params.iteration}`,
    `Topic: ${params.topic}`,
    `Current question: ${params.question}`,
    `Working hypotheses: ${params.hypotheses.join("; ") || "none"}`,
    `Prior iteration notes:\n${priorNotes || "none"}`,
  ].join("\n");
}

function evaluatorPrompt(params: {
  topic: string;
  question: string;
  current: IterationResult;
  remainingBudget: number;
}): string {
  return [
    "You are a strict research evaluator.",
    "Return JSON only.",
    "Schema: { needsMore: boolean, nextQuestion?: string, reason: string }",
    `Topic: ${params.topic}`,
    `Question evaluated: ${params.question}`,
    `Findings: ${params.current.findings.join("; ") || "none"}`,
    `Risks: ${params.current.risks.join("; ") || "none"}`,
    `Remaining iteration budget: ${params.remainingBudget}`,
  ].join("\n");
}

function synthesisPrompt(params: { topic: string; sections: ResearchSection[] }): string {
  const compactSections = params.sections
    .map((section) => `${section.heading}\n${section.content}`)
    .join("\n\n");
  return [
    "You are a research editor producing a concise final synthesis.",
    "Return JSON only.",
    "Schema: { summary: string, conclusions: string[] }",
    `Topic: ${params.topic}`,
    `Section drafts:\n${compactSections}`,
  ].join("\n");
}

export async function runLocalResearch(
  config: ResearchRunConfig,
  options?: LocalResearchEngineOptions,
): Promise<ResearchReport> {
  const query = config.query.trim();
  if (!query) {
    throw new Error("Research query is required");
  }
  const maxIterations = resolveIterations(config);
  const timeoutMs = resolveTimeout(config);
  const runJson = options?.runJson ?? runLocalAiJson;

  const primary = resolvePrimaryModel(options?.config);
  const provider = options?.provider ?? primary.provider;
  const model = options?.model ?? primary.model;

  const planner = coercePlannerResult(
    await runJson<unknown>({
      prompt: plannerPrompt(query),
      timeoutMs,
      config: options?.config,
      provider,
      model,
      authProfileId: options?.authProfileId,
    }),
    query,
  );

  const iterationResults: IterationResult[] = [];
  const sections: ResearchSection[] = [];
  const citations: ResearchCitation[] = [];
  let currentQuestion = normalizeQuestion(planner.focusQuestions[0], query);

  for (let index = 0; index < maxIterations; index += 1) {
    const iteration = index + 1;
    const draft = coerceIterationResult(
      await runJson<unknown>({
        prompt: iterationPrompt({
          topic: query,
          question: currentQuestion,
          hypotheses: planner.hypotheses,
          prior: iterationResults,
          iteration,
        }),
        timeoutMs,
        config: options?.config,
        provider,
        model,
        authProfileId: options?.authProfileId,
      }),
      `Iteration ${iteration}`,
    );

    iterationResults.push(draft);
    sections.push(toSection(iteration, draft));
    citations.push(buildCitation(iteration, draft.heading));

    const remainingBudget = maxIterations - iteration;
    if (remainingBudget <= 0) {
      break;
    }

    const evaluation = coerceEvaluatorResult(
      await runJson<unknown>({
        prompt: evaluatorPrompt({
          topic: query,
          question: currentQuestion,
          current: draft,
          remainingBudget,
        }),
        timeoutMs,
        config: options?.config,
        provider,
        model,
        authProfileId: options?.authProfileId,
      }),
    );

    if (!evaluation.needsMore) {
      break;
    }
    currentQuestion = normalizeQuestion(evaluation.nextQuestion, currentQuestion);
  }

  const synthesisFallback =
    iterationResults[iterationResults.length - 1]?.findings.join("; ") ||
    "Local iterative analysis completed without an explicit synthesis summary.";
  const synthesis = coerceSynthesisResult(
    await runJson<unknown>({
      prompt: synthesisPrompt({ topic: query, sections }),
      timeoutMs,
      config: options?.config,
      provider,
      model,
      authProfileId: options?.authProfileId,
    }),
    synthesisFallback,
  );

  if (synthesis.conclusions.length > 0) {
    sections.push({
      heading: "Conclusions",
      content: synthesis.conclusions.map((line, index) => `${index + 1}. ${line}`).join("\n"),
      citations: citations.map((citation) => citation.id),
    });
  }

  return {
    title: planner.title,
    summary: synthesis.summary,
    sections,
    citations,
    generatedAt: new Date().toISOString(),
  };
}
