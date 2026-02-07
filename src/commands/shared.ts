import type { PluginCommandResult } from "../types/plugin-api.js";

export function formatMissingArgsUsage(command: string, usage: string): PluginCommandResult {
  return {
    text: `Usage: /${command} ${usage}`,
  };
}

export function formatScaffoldedReply(params: {
  mode: "research" | "oracle" | "explore" | "librarian";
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
