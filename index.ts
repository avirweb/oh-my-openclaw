import type { OpenClawPluginApi } from "./src/types/plugin-api.js";
import { handleExploreCommand } from "./src/commands/explore.js";
import { handleLibrarianCommand } from "./src/commands/librarian.js";
import { handleOracleCommand } from "./src/commands/oracle.js";
import { handleResearchCommand } from "./src/commands/research.js";

export default function register(api: OpenClawPluginApi) {
  api.registerCommand({
    name: "research",
    description: "Start deep research on a topic.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleResearchCommand,
  });
  api.registerCommand({
    name: "oracle",
    description: "Ask the oracle agent for analysis.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleOracleCommand,
  });
  api.registerCommand({
    name: "explore",
    description: "Explore codebase structure and patterns.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleExploreCommand,
  });
  api.registerCommand({
    name: "librarian",
    description: "Research docs and implementation examples.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleLibrarianCommand,
  });
}
