import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFailureReplay } from '../scripts/generate-failure-replay';

test('the shared replay reflects real engine behavior with a deterministic provider mock', async () => {
  const fixture = await createFailureReplay();
  const checkedIn = JSON.parse(readFileSync(new URL('../src/failure-replay.json', import.meta.url), 'utf-8'));
  assert.deepEqual(fixture, checkedIn, 'Regenerate with npm run demo:failure');
  assert.equal(fixture.failed.status, 'failed');
  assert.equal(fixture.failed.calls, 3);
  assert.deepEqual(fixture.failed.turns.map(turn => turn.id), ['A1', 'B1']);
  assert.equal(fixture.failed.judgment, null);
  assert.equal(fixture.failed.outcome, null);
  assert.equal(fixture.retried.status, 'completed');
  assert.equal(fixture.retried.calls, 7);
  assert.equal(fixture.retried.turns.length, 6);
  assert.equal(fixture.retried.outcome, 'draw');
  assert.notEqual(fixture.retried.input.requestId, fixture.failed.input.requestId);
});
