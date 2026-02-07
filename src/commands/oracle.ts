import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatModeSteeredReply } from "./shared.js";

export async function handleOracleCommand(ctx: PluginCommandContext): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("oracle", "<question>");
  }
  return formatModeSteeredReply({ mode: "oracle", query });
}
