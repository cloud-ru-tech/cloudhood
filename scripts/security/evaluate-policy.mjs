import { readFileSync } from 'node:fs';

const rank = { LOW: 1, MODERATE: 2, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };

export function readPolicy(path) {
  const policy = JSON.parse(readFileSync(path, 'utf8'));
  for (const scope of ['runtime', 'build', 'unknown']) {
    const { block, warn } = policy[scope] ?? {};
    if (!Array.isArray(block) || !Array.isArray(warn) || !block.includes('CRITICAL') ||
        [...block, ...warn].some(level => !Object.hasOwn(rank, level) || level === 'MEDIUM') ||
        block.some(level => warn.includes(level))) throw Error('Invalid policy for ' + scope);
  }
  return policy;
}

export function evaluate(entry, baseline, policy) {
  if (entry.exploited) return 'blocking';
  const level = entry.severity === 'MEDIUM' ? 'MODERATE' : entry.severity;
  const affected = entry.packages.filter(pkg => policy[pkg.environment].block.includes(level));
  if (!affected.length) {
    return entry.packages.some(pkg => policy[pkg.environment].warn.includes(level)) ? 'warning' : 'info';
  }
  const unchanged = affected.every(pkg => baseline?.some(old =>
    old.ids.some(id => entry.ids.includes(id)) && rank[old.severity] >= rank[level] &&
    old.packages.some(prev => prev.packageName === pkg.packageName &&
      prev.installedVersion === pkg.installedVersion && prev.environment === pkg.environment)));
  return unchanged ? 'present in baseline' : 'blocking';
}
