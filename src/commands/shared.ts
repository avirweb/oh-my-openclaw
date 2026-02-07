import { getAdvancedAgentMode, type AdvancedAgentModeId } from "../agents/modes.js";
import type { PluginCommandResult } from "../types/plugin-api.js";

export function formatMissingArgsUsage(command: string, usage: string): PluginCommandResult {
  return {
    text: `Usage: /${command} ${usage}`,
  };
}

export function formatScaffoldedReply(params: {
  mode:
    | "research"
    | "planner"
    | "oracle"
    | "librarian"
    | "explore"
    | "hephaestus"
    | "prometheus"
    | "sisyphus"
    | "atlas";
  query: string;
}): PluginCommandResult {
  const trimmed = params.query.trim();
  return {
    text: [
      `Mode: ${params.mode}`,
      `Accepted query: ${trimmed}`,
      "This command is scaffolded and will be wired to advanced agents in upcoming tasks.",
    ].join("\n"),
  };
}

function classifyModeExecution(modeId: AdvancedAgentModeId): "read-only" | "execution" {
  const deny = new Set(getAdvancedAgentMode(modeId).toolPolicy.denyTools);
  return deny.has("write") || deny.has("edit") || deny.has("apply_patch")
    ? "read-only"
    : "execution";
}

export function formatModeSteeredReply(params: {
  mode: AdvancedAgentModeId;
  query: string;
}): PluginCommandResult {
  const trimmed = params.query.trim();
  const mode = getAdvancedAgentMode(params.mode);
  const execution = classifyModeExecution(params.mode);
  const denied = mode.toolPolicy.denyTools.length > 0 ? mode.toolPolicy.denyTools.join(", ") : "none";

  return {
    text: [
      `Mode: ${mode.id}`,
      `Profile: ${mode.label} (${execution})`,
      `Intent: ${trimmed}`,
      `Steering: ${mode.description}`,
      `Policy deny tools: ${denied}`,
      `System prompt: ${mode.systemPrompt}`,
    ].join("\n"),
  };
}
