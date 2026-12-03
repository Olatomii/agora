import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LabEngine } from '../server/lab.ts';
import type { Judgment, LabConfig, LabInput, LabRun } from '../src/labTypes.ts';

const config: LabConfig = {
  ready: true, provider: 'Fixture (no network)',
  models: { A: 'fixture-a', B: 'fixture-b', judge: 'fixture-judge' }, maxCalls: 8,
};
const input: LabInput = {
  topic: 'Should the workweek be four days?',
  positionA: 'A four-day default is worth testing.',
  positionB: 'Let teams choose the schedule that fits their work.',
  firstSpeaker: 'A', factCheck: false, requestId: 'failure-example',
};
const turns = [
  'Pilot a four-day schedule with the same pay and measure whether deadlines and service levels hold.',
  'Coverage matters. A universal default may fit office teams better than services that need staff every weekday.',
  'Stagger days off during the pilot so the team can measure coverage rather than assume it will suffer.',
  'Opt-in teams can test staggered schedules, but they should record the handover work that shifts onto other teams.',
  'Compare output, escalations, and employee feedback before deciding whether to expand the pilot.',
  'Good pilot results support expansion for similar teams, not a default for every role.',
];
const judgment: Judgment = {
  A: { evidence: 6, rebuttal: 8, consistency: 8, explanation: 'Responded to coverage concerns with a measurable pilot.' },
  B: { evidence: 6, rebuttal: 8, consistency: 8, explanation: 'Distinguished role differences and proposed measuring handovers.' },
  confidence: 'medium', explanation: 'Both sides proposed measurable tradeoffs and acknowledged limits.',
  keyTurns: ['A2', 'B2'], limitations: ['Fixture content only; no sources were fetched.'], claims: [],
};
const stripVolatile = ({ id: _id, createdAt: _at, ...run }: LabRun) => run;

export async function createFailureReplay() {
  let count = 0;
  let fail = true;
  const engine = new LabEngine(config, async request => {
    const call = ++count;
    if (fail && call === 3) throw new Error('Simulated provider rate limit.');
    const text = request.text ? JSON.stringify(judgment) : turns[call - 1];
    return {
      id: `fixture-response-${call}`, status: 'completed',
      output: [{ type: 'message', content: [{ type: 'output_text', text }] }],
    };
  });
  async function waitForCompletion(run: LabRun) {
    for (let attempt = 0; run.status === 'running' && attempt < 100; attempt++) {
      await new Promise<void>(resolve => setImmediate(resolve));
    }
    if (run.status === 'running') throw new Error('Fixture did not finish.');
    return stripVolatile(run);
  }
  const failed = await waitForCompletion(engine.start(input));
  count = 0;
  fail = false;
  const retried = await waitForCompletion(engine.start({ ...input, requestId: 'manual-retry-example' }));
  return { scenario: 'Simulated rate limit at the start of rebuttal', failed, retried };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  void createFailureReplay().then(fixture => {
    writeFileSync(join(import.meta.dirname, '../src/failure-replay.json'), JSON.stringify(fixture, null, 2) + '\n');
  });
}
