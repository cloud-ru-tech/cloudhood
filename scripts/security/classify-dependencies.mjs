import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

export function readGraph(directory) {
  const script = 'import json,sys,yaml; json.dump(yaml.safe_load(sys.stdin.buffer),sys.stdout)';
  const lock = JSON.parse(execFileSync('python3', ['-I', '-c', script], {
    input: readFileSync(join(directory, 'pnpm-lock.yaml')),
    maxBuffer: 32 * 1024 * 1024,
  }));
  return classify(lock);
}

export function classify({ lockfileVersion, importers, snapshots }) {
  if (lockfileVersion !== '9.0' || !importers?.['.'] || !snapshots) throw Error('Expected pnpm lockfile v9');
  const graph = new Map();
  const visited = new Set();
  // Visit all runtime paths first, including optional and peer-resolved snapshots.
  for (const environment of ['runtime', 'build']) {
    const queue = [];
    function enqueue(edges, path) {
      for (const [name, spec] of Object.entries(edges ?? {})) {
        const ref = spec.version ?? spec;
        const key = Object.hasOwn(snapshots, name + '@' + ref) ? name + '@' + ref : ref;
        if (!Object.hasOwn(snapshots, key)) throw Error('Unresolved lockfile edge ' + name + '@' + ref);
        const id = key.split('(')[0];
        const chain = [...path, id];
        if (!graph.has(id)) graph.set(id, { environment, chain, dependencyType: 'transitive' });
        if (!path.length) graph.get(id).dependencyType = 'direct';
        if (!visited.has(key)) queue.push([key, chain]);
        visited.add(key);
      }
    }
    for (const root of Object.values(importers)) {
      if (environment === 'build') enqueue(root.devDependencies, []);
      else {
        enqueue(root.dependencies, []);
        enqueue(root.optionalDependencies, []);
      }
    }
    for (const [key, chain] of queue) {
      enqueue(snapshots[key].dependencies, chain);
      enqueue(snapshots[key].optionalDependencies, chain);
    }
  }
  return graph;
}
