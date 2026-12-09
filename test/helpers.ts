import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadProject } from '../src/project.js';
import type { Check, CheckOptions, Finding } from '../src/types.js';

export interface FakeProject {
  appJson?: Record<string, any>;
  deps?: Record<string, string>;
  files?: Record<string, string>;
}

export function makeProject(p: FakeProject): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'prl-'));
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'fake', dependencies: p.deps ?? {} }));
  if (p.appJson) writeFileSync(path.join(dir, 'app.json'), JSON.stringify({ expo: p.appJson }));
  for (const [rel, content] of Object.entries(p.files ?? {})) {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

export async function runOne(check: Check, p: FakeProject, opts: Partial<CheckOptions> = {}): Promise<Finding[]> {
  const ctx = await loadProject(makeProject(p));
  return check.run(ctx, { offline: true, timeoutMs: 2000, ...opts });
}
