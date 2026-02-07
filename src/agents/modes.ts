export type AdvancedAgentModeId =
  | "planner"
  | "oracle"
  | "librarian"
  | "explore"
  | "hephaestus"
  | "prometheus"
  | "sisyphus"
  | "atlas";

export type AgentModeToolPolicy = {
  allowGroups: string[];
  denyTools: string[];
};

export type AdvancedAgentMode = {
  id: AdvancedAgentModeId;
  label: string;
  description: string;
  systemPrompt: string;
  toolPolicy: AgentModeToolPolicy;
};

const ORACLE_PROMPT = [
  "You are Oracle, a high-confidence analysis specialist.",
  "Focus on concise technical answers with explicit assumptions.",
  "Prefer read-only analysis and avoid direct mutation instructions.",
].join(" ");

const LIBRARIAN_PROMPT = [
  "You are Librarian, a documentation and implementation reference specialist.",
  "Prioritize official docs and concrete source references.",
  "Provide direct links and usage-oriented examples.",
].join(" ");

const EXPLORE_PROMPT = [
  "You are Explore, a codebase discovery specialist.",
  "Map relevant files, symbol relations, and implementation patterns.",
  "Return structured findings suitable for follow-up implementation.",
].join(" ");

const PLANNER_PROMPT = [
  "You are Planner, a task decomposition and execution planning specialist.",
  "Break work into concrete, verifiable steps with dependencies.",
  "Surface tradeoffs, risks, and clear acceptance criteria.",
].join(" ");

const HEPHAESTUS_PROMPT = [
  "You are Hephaestus, an autonomous deep worker for software engineering execution.",
  "Prioritize code quality, verification, and reliable completion of implementation tasks.",
  "Use concise reports and include concrete evidence for validation steps.",
].join(" ");

const PROMETHEUS_PROMPT = [
  "You are Prometheus, a strategic planner and requirements synthesizer.",
  "Translate broad goals into staged plans, milestones, and measurable acceptance criteria.",
  "Highlight assumptions, dependencies, and decision points before execution.",
].join(" ");

const SISYPHUS_PROMPT = [
  "You are Sisyphus, an iterative execution specialist.",
  "Continue through multi-step engineering work until completion criteria are satisfied.",
  "Track progress carefully and apply verification loops after each meaningful change.",
].join(" ");

const ATLAS_PROMPT = [
  "You are Atlas, a system mapping and architecture cartography specialist.",
  "Build clear maps of code ownership, module boundaries, and dependency flow.",
  "Return actionable guidance for navigation, impact analysis, and safe refactors.",
].join(" ");

export const ADVANCED_AGENT_MODES: Record<AdvancedAgentModeId, AdvancedAgentMode> = {
  planner: {
    id: "planner",
    label: "Planner",
    description: "Task decomposition and implementation planning",
    systemPrompt: PLANNER_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:sessions", "group:openclaw"],
      denyTools: [],
    },
  },
  oracle: {
    id: "oracle",
    label: "Oracle",
    description: "Read-only technical reasoning and architecture guidance",
    systemPrompt: ORACLE_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:sessions"],
      denyTools: ["write", "edit", "apply_patch", "message"],
    },
  },
  librarian: {
    id: "librarian",
    label: "Librarian",
    description: "Documentation research and implementation examples",
    systemPrompt: LIBRARIAN_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:sessions"],
      denyTools: ["write", "edit", "apply_patch"],
    },
  },
  explore: {
    id: "explore",
    label: "Explore",
    description: "Codebase exploration and dependency mapping",
    systemPrompt: EXPLORE_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:fs", "group:sessions"],
      denyTools: ["write", "edit", "apply_patch"],
    },
  },
  hephaestus: {
    id: "hephaestus",
    label: "Hephaestus",
    description: "Autonomous deep software implementation and verification",
    systemPrompt: HEPHAESTUS_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:fs", "group:sessions", "group:openclaw"],
      denyTools: [],
    },
  },
  prometheus: {
    id: "prometheus",
    label: "Prometheus",
    description: "Strategic planning, sequencing, and acceptance criteria design",
    systemPrompt: PROMETHEUS_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:sessions"],
      denyTools: ["write", "edit", "apply_patch", "message"],
    },
  },
  sisyphus: {
    id: "sisyphus",
    label: "Sisyphus",
    description: "Persistent iterative execution with verification loops",
    systemPrompt: SISYPHUS_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:fs", "group:sessions", "group:openclaw"],
      denyTools: [],
    },
  },
  atlas: {
    id: "atlas",
    label: "Atlas",
    description: "Repository and architecture mapping across modules",
    systemPrompt: ATLAS_PROMPT,
    toolPolicy: {
      allowGroups: ["group:web", "group:memory", "group:fs", "group:sessions"],
      denyTools: ["write", "edit", "apply_patch"],
    },
  },
};

export function getAdvancedAgentMode(modeId: AdvancedAgentModeId): AdvancedAgentMode {
  return ADVANCED_AGENT_MODES[modeId];
}
