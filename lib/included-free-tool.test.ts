import assert from 'node:assert/strict';
import test from 'node:test';
import { countPricedOwnedTools, isIncludedFreeTool } from './included-free-tool';

test('the first priced tool is included free when no priced tools are owned', () => {
  assert.equal(isIncludedFreeTool({
    owned: false,
    shelfCents: 200,
    specificallyCovered: false,
    pricedOwnedCount: 0,
    freeSlots: 2,
  }), true);
});

test('the second priced tool is included free when one priced tool is owned', () => {
  assert.equal(isIncludedFreeTool({
    owned: false,
    shelfCents: 200,
    specificallyCovered: false,
    pricedOwnedCount: 1,
    freeSlots: 2,
  }), true);
});

test('a later priced tool is not included free after the free slots are used', () => {
  assert.equal(isIncludedFreeTool({
    owned: false,
    shelfCents: 200,
    specificallyCovered: false,
    pricedOwnedCount: 2,
    freeSlots: 2,
  }), false);
});

test('a zero-price tool is not marked as an included free slot', () => {
  assert.equal(isIncludedFreeTool({
    owned: false,
    shelfCents: 0,
    specificallyCovered: false,
    pricedOwnedCount: 0,
    freeSlots: 2,
  }), false);
});

test('owned priced tools count toward the free slots, and zero-price tools do not', () => {
  const prices = new Map([
    ['notes', 2],
    ['maintenance', 0],
    ['calendar', 2],
  ]);
  assert.equal(countPricedOwnedTools(['notes', 'maintenance'], prices, new Set()), 1);
  assert.equal(countPricedOwnedTools(['notes', 'calendar'], prices, new Set(['calendar'])), 1);
});
