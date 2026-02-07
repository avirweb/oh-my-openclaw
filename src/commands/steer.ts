import { getAdvancedAgentMode } from "../agents/modes.js";
import { detectSteering, formatDirectiveMessage } from "../steering/detector.js";
import type { PluginCommandContext, PluginCommandResult } from "../types/plugin-api.js";
import { formatMissingArgsUsage, formatModeSteeredReply } from "./shared.js";

export async function handleSteerCommand(ctx: PluginCommandContext): Promise<PluginCommandResult> {
  const query = ctx.args?.trim();
  if (!query) {
    return formatMissingArgsUsage("steer", "<prompt>");
  }

  const detection = detectSteering(query);
  const directives = detection.directives.length > 0 ? detection.directives.join(", ") : "none";
  const keywordSample = detection.matchedKeywords.slice(0, 20).join(", ") || "none";
  const lines: string[] = [
    "Steering detector",
    `Detected directives: ${directives}`,
    `Matched keywords: ${keywordSample}`,
  ];

  if (detection.directives.length > 0) {
    lines.push(...detection.directives.map((directive) => formatDirectiveMessage(directive)));
  }

  if (!detection.recommendedMode) {
    lines.push("Recommended mode: none");
    return { text: lines.join("\n") };
  }

  const mode = getAdvancedAgentMode(detection.recommendedMode);
  lines.push(`Recommended mode: ${mode.id} (${mode.label})`);

  const steered = formatModeSteeredReply({ mode: mode.id, query });
  return {
    text: [lines.join("\n"), steered.text ?? ""].join("\n\n").trim(),
  };
}
