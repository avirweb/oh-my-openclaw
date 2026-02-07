import type { OpenClawPluginApi } from "./src/types/plugin-api.js";
import { handleAtlasCommand } from "./src/commands/atlas.js";
import { handleExploreCommand } from "./src/commands/explore.js";
import { handleHephaestusCommand } from "./src/commands/hephaestus.js";
import { handleLibrarianCommand } from "./src/commands/librarian.js";
import { handleOracleCommand } from "./src/commands/oracle.js";
import { handlePrometheusCommand } from "./src/commands/prometheus.js";
import { handleResearchCommand } from "./src/commands/research.js";
import { handleSisyphusCommand } from "./src/commands/sisyphus.js";
import { handleSteerCommand } from "./src/commands/steer.js";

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
  api.registerCommand({
    name: "hephaestus",
    description: "Run autonomous deep implementation and verification mode.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleHephaestusCommand,
  });
  api.registerCommand({
    name: "prometheus",
    description: "Generate strategic plans and acceptance criteria.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handlePrometheusCommand,
  });
  api.registerCommand({
    name: "sisyphus",
    description: "Run iterative execution mode with verification loops.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleSisyphusCommand,
  });
  api.registerCommand({
    name: "atlas",
    description: "Map architecture, ownership, and dependency flow.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleAtlasCommand,
  });
  api.registerCommand({
    name: "steer",
    description: "Detect steering keywords and recommend the best packed mode.",
    acceptsArgs: true,
    requireAuth: true,
    handler: handleSteerCommand,
  });
}
