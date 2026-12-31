import test from 'node:test';
import assert from 'node:assert/strict';
import { readGraph, classify } from '../classify-dependencies.mjs';
import { readPolicy, evaluate } from '../evaluate-policy.mjs';

const policy = readPolicy('.github/security/security-policy.json');
const finding = (environment, severity, exploited = false) => ({
  ids: ['CVE-2026-12345'], severity, exploited,
  packages: [{ packageName: 'example', installedVersion: '1', environment }],
});

for (const [scope, severity, result, exploited] of [
  ['build', 'HIGH', 'warning'],
  ['build', 'CRITICAL', 'blocking'],
  ['build', 'LOW', 'blocking', true],
  ['runtime', 'HIGH', 'blocking'],
  ['runtime', 'CRITICAL', 'blocking'],
  ['runtime', 'MEDIUM', 'warning'],
  ['unknown', 'HIGH', 'blocking'],
  ['build', 'MODERATE', 'info'],
]) test(scope + ' ' + severity, () => {
  assert.equal(evaluate(finding(scope, severity, exploited), [], policy), result);
});

test('PR compares scope, severity and version', () => {
  const high = finding('runtime', 'HIGH');
  assert.equal(evaluate(high, [high], policy), 'present in baseline');
  assert.equal(evaluate(high, [finding('build', 'HIGH')], policy), 'blocking');
  assert.equal(evaluate(high, [finding('runtime', 'MODERATE')], policy), 'blocking');
  const old = structuredClone(high);
  old.packages[0].installedVersion = '2';
  assert.equal(evaluate(high, [old], policy), 'blocking');
  assert.equal(evaluate(high, null, policy), 'blocking');
});

test('shared, optional, peer, cyclic and version-specific edges', () => {
  const graph = classify({
    lockfileVersion: '9.0',
    importers: { '.': { dependencies: { app: '1' }, devDependencies: { tool: '1' } } },
    snapshots: {
      'app@1': { optionalDependencies: { shared: '1(peer@1)' } },
      'shared@1(peer@1)': { dependencies: { app: '1' } },
      'tool@1': { dependencies: { shared: '1(peer@1)', alias: 'shared@2' } },
      'shared@2': {},
    },
  });
  assert.equal(graph.get('shared@1').environment, 'runtime');
  assert.equal(graph.get('shared@2').environment, 'build');
  assert.deepEqual(graph.get('shared@1').chain, ['app@1', 'shared@1']);
});

test('repository lockfile resolves', () => assert.ok(readGraph('.').size));
