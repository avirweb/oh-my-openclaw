import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatScaffoldedReply } from "./shared.js";

export async function handleExploreCommand(
  ctx: PluginCommandContext,
): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("explore", "<query>");
  }
  return formatScaffoldedReply({ mode: "explore", query });
}
