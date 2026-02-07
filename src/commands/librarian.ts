import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatScaffoldedReply } from "./shared.js";

export async function handleLibrarianCommand(
  ctx: PluginCommandContext,
): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("librarian", "<query>");
  }
  return formatScaffoldedReply({ mode: "librarian", query });
}
