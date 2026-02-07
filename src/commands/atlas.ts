import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatModeSteeredReply } from "./shared.js";

export async function handleAtlasCommand(ctx: PluginCommandContext): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("atlas", "<goal>");
  }
  return formatModeSteeredReply({ mode: "atlas", query });
}
