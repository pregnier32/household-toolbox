export function isIncludedFreeTool(input: {
  owned: boolean;
  shelfCents: number;
  specificallyCovered: boolean;
  pricedOwnedCount: number;
  freeSlots: number;
}): boolean {
  if (input.owned || input.shelfCents <= 0 || input.specificallyCovered) return false;
  if (input.freeSlots <= 0) return false;
  return input.pricedOwnedCount < input.freeSlots;
}

export function countPricedOwnedTools(
  ownedToolIds: Iterable<string>,
  priceByToolId: Map<string, number>,
  specificallyCoveredIds: Set<string>,
): number {
  let count = 0;
  for (const toolId of ownedToolIds) {
    if (specificallyCoveredIds.has(toolId)) continue;
    const price = priceByToolId.get(toolId);
    if (price == null || price > 0) count += 1;
  }
  return count;
}
