export type AdvancedAgentModeId = "planner" | "oracle" | "librarian" | "explore";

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
};

export function getAdvancedAgentMode(modeId: AdvancedAgentModeId): AdvancedAgentMode {
  return ADVANCED_AGENT_MODES[modeId];
}
