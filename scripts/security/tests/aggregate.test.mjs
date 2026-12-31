import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

for (const [scenario, expected] of [
  ['build', 0], ['runtime', 1], ['unknown', 1], ['scanner failure', 2], ['broken JSON', 2],
]) test('aggregate: ' + scenario, t => {
  const cwd = mkdtempSync(join(tmpdir(), 'security-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const save = (path, data) => writeFileSync(join(cwd, path), JSON.stringify(data));
  const root = scenario === 'runtime' ? 'dependencies' : 'devDependencies';
  save('pnpm-lock.yaml', {
    lockfileVersion: '9.0', importers: { '.': { [root]: { demo: { version: '1' } } } },
    snapshots: { 'demo@1': {} },
  });
  const version = scenario === 'unknown' ? '2' : '1';
  const id = 'CVE-2026-12345';
  const success = { status: 'success' };
  save('exceptions.json', { exceptions: [] });
  save('scanner-status.json', { scanners: {
    pnpm: success, osv: success, trivy: scenario === 'scanner failure' ? { status: 'error' } : success,
  } });
  save('pnpm-audit.json', { advisories: { example: {
    module_name: 'demo', cves: [id], severity: 'high', findings: [{ version }],
  } } });
  save('osv.json', { results: [{ packages: [{
    package: { name: 'demo', version }, vulnerabilities: [{ id }],
  }] }] });
  save('trivy.json', { Results: [{ Target: 'pnpm-lock.yaml', Vulnerabilities: [{
    VulnerabilityID: id, PkgName: 'demo', InstalledVersion: version, Severity: 'HIGH',
  }] }] });
  if (scenario === 'broken JSON') writeFileSync(join(cwd, 'osv.json'), '{');
  const result = spawnSync(process.execPath, [
    resolve('scripts/security/aggregate-vulnerabilities.mjs'), '--reports-dir', '.', '--event-name', 'local',
    '--exceptions', 'exceptions.json', '--policy', resolve('.github/security/security-policy.json'),
  ], { cwd, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } });
  assert.equal(result.status, expected, result.stderr);
  const report = JSON.parse(readFileSync(join(cwd, 'aggregate.json')));
  assert.equal(report.current.length, 1);
  if (expected !== 2) {
    assert.equal(report.current[0].packages[0].environment, scenario);
    assert.equal(report.current[0].sources.length, 3);
    assert.equal(report.current[0].status, expected ? 'blocking' : 'warning');
  }
});
