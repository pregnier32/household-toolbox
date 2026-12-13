type LandingTool = {
  isOwned?: boolean;
  isActive?: boolean;
};

export function hasEnabledTools(tools: LandingTool[]): boolean {
  return tools.some((tool) => tool.isOwned === true && tool.isActive === true);
}

export function shouldLandOnStore(input: {
  canOpenStore: boolean;
  tools: LandingTool[];
  requestedToolsTab: boolean;
  userChoseTab: boolean;
  accessUnverified: boolean;
}): boolean {
  if (!input.canOpenStore) return false;
  if (input.requestedToolsTab || input.userChoseTab || input.accessUnverified) return false;
  return !hasEnabledTools(input.tools);
}
