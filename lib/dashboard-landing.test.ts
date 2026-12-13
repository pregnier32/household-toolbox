import assert from 'node:assert/strict';
import test from 'node:test';
import { hasEnabledTools, shouldLandOnStore } from './dashboard-landing';

const emptyAccount = {
  canOpenStore: true,
  tools: [{ isOwned: false, isActive: false }],
  requestedToolsTab: false,
  userChoseTab: false,
  accessUnverified: false,
};

test('an account with no enabled tools lands on the store', () => {
  assert.equal(shouldLandOnStore(emptyAccount), true);
  assert.equal(hasEnabledTools([]), false);
});

test('an account with an active owned tool stays on the tool box', () => {
  assert.equal(
    shouldLandOnStore({
      ...emptyAccount,
      tools: [{ isOwned: true, isActive: true }],
    }),
    false,
  );
});

test('an owned tool that is being removed does not count as enabled', () => {
  assert.equal(
    shouldLandOnStore({
      ...emptyAccount,
      tools: [{ isOwned: true, isActive: false }],
    }),
    true,
  );
});

test('a household member who cannot open the store stays on the tool box', () => {
  assert.equal(shouldLandOnStore({ ...emptyAccount, canOpenStore: false }), false);
});

test('an explicit tool box link stays on the tool box', () => {
  assert.equal(shouldLandOnStore({ ...emptyAccount, requestedToolsTab: true }), false);
});

test('a tab chosen before tools finish loading is left alone', () => {
  assert.equal(shouldLandOnStore({ ...emptyAccount, userChoseTab: true }), false);
});

test('an unverified tool list does not send the account to the store', () => {
  assert.equal(shouldLandOnStore({ ...emptyAccount, accessUnverified: true }), false);
});
