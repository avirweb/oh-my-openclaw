import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatModeSteeredReply } from "./shared.js";

export async function handleSisyphusCommand(
  ctx: PluginCommandContext,
): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("sisyphus", "<goal>");
  }
  return formatModeSteeredReply({ mode: "sisyphus", query });
}
