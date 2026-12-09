import { ALL_CHECKS } from './checks/index.js';
import { loadProject, type LoadOptions } from './project.js';
import type { Check, CheckOptions, CheckResult, ProjectContext, Risk } from './types.js';

export interface RunResult {
  ctx: ProjectContext;
  results: CheckResult[];
}

const ORDER: Record<Risk, number> = { alto: 0, medio: 1, baixo: 2 };

export async function runChecks(
  root: string,
  opts: Partial<CheckOptions> & LoadOptions & { only?: string[] } = {},
  checks: Check[] = ALL_CHECKS,
): Promise<RunResult> {
  const ctx = await loadProject(root, { configFile: opts.configFile });
  const checkOpts: CheckOptions = { offline: opts.offline ?? false, timeoutMs: opts.timeoutMs ?? 8000, fetchImpl: opts.fetchImpl };
  const selected = opts.only?.length ? checks.filter((c) => opts.only!.includes(c.id)) : checks;
  const results: CheckResult[] = [];
  for (const check of selected) {
    try {
      const findings = await check.run(ctx, checkOpts);
      findings.sort((a, b) => ORDER[a.risk] - ORDER[b.risk]);
      results.push({ check, findings });
    } catch (err: any) {
      results.push({ check, findings: [], error: String(err?.message ?? err) });
    }
  }
  return { ctx, results };
}

export function countByRisk(results: CheckResult[]): Record<Risk, number> {
  const c: Record<Risk, number> = { alto: 0, medio: 0, baixo: 0 };
  for (const r of results) for (const f of r.findings) c[f.risk]++;
  return c;
}
