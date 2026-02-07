export type PluginCommandResult = {
  text?: string;
};

export type PluginCommandContext = {
  senderId?: string;
  channel: string;
  isAuthorizedSender: boolean;
  args?: string;
  commandBody: string;
  config: unknown;
};

export type PluginCommandDefinition = {
  name: string;
  description: string;
  acceptsArgs?: boolean;
  requireAuth?: boolean;
  handler: (ctx: PluginCommandContext) => PluginCommandResult | Promise<PluginCommandResult>;
};

export type OpenClawPluginApi = {
  registerCommand: (command: PluginCommandDefinition) => void;
};
