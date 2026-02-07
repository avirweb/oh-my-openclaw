import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatModeSteeredReply } from "./shared.js";

export async function handlePrometheusCommand(
  ctx: PluginCommandContext,
): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("prometheus", "<goal>");
  }
  return formatModeSteeredReply({ mode: "prometheus", query });
}
