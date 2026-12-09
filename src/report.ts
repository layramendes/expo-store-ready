import path from 'node:path';
import { countByRisk, type RunResult } from './run.js';
import type { Lang, Risk, Store } from './types.js';

const RISK_LABEL: Record<Lang, Record<Risk, string>> = {
  pt: { alto: 'ALTO', medio: 'MÉDIO', baixo: 'BAIXO' },
  en: { alto: 'HIGH', medio: 'MEDIUM', baixo: 'LOW' },
};
const STORE_LABEL: Record<Lang, Record<Store, string>> = {
  pt: { apple: 'Apple', google: 'Google Play', ambas: 'Apple e Google Play' },
  en: { apple: 'Apple', google: 'Google Play', ambas: 'Apple and Google Play' },
};
const L = {
  pt: {
    header: 'Pré-revisão de loja',
    summary: (a: number, m: number, b: number, ok: number, n: number) =>
      `Resultado: ${a} risco(s) alto(s), ${m} médio(s), ${b} baixo(s) · ${ok} de ${n} checagens sem problema`,
    what: 'O quê',
    fix: 'Como corrigir',
    rule: 'Regra',
    where: 'Onde',
    passed: 'Sem problema',
    error: 'Erro ao checar',
    notes: 'Avisos',
    disclaimer:
      'Isto é uma pré-revisão automática: reduz recusas comuns, mas não garante aprovação. A decisão final é sempre da Apple e do Google.',
    offline: 'Links não foram testados (--offline).',
  },
  en: {
    header: 'Store pre-review',
    summary: (a: number, m: number, b: number, ok: number, n: number) =>
      `Result: ${a} high, ${m} medium, ${b} low risk(s) · ${ok} of ${n} checks passed`,
    what: 'What',
    fix: 'How to fix',
    rule: 'Rule',
    where: 'Where',
    passed: 'Passed',
    error: 'Check failed to run',
    notes: 'Notes',
    disclaimer:
      'This is an automated pre-review: it reduces common rejections but does not guarantee approval. Apple and Google always have the final say.',
    offline: 'Links were not tested (--offline).',
  },
};

export function formatText(run: RunResult, lang: Lang, opts: { offline?: boolean; color?: boolean } = {}): string {
  const t = L[lang];
  const color = opts.color ?? false;
  const paint = (code: string, s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  const riskColor: Record<Risk, string> = { alto: '31;1', medio: '33;1', baixo: '36' };
  const out: string[] = [];
  const name = run.ctx.expo.name ?? run.ctx.pkg.name ?? path.basename(run.ctx.root);
  out.push(paint('1', `${t.header} · ${name}`));
  const c = countByRisk(run.results);
  const ok = run.results.filter((r) => r.findings.length === 0 && !r.error).length;
  out.push(t.summary(c.alto, c.medio, c.baixo, ok, run.results.length));
  out.push('');

  for (const r of run.results) {
    for (const f of r.findings) {
      out.push(paint(riskColor[f.risk], `${RISK_LABEL[lang][f.risk]} · ${STORE_LABEL[lang][f.store]} · ${f.title[lang]}`));
      out.push(`  ${t.what}: ${f.detail[lang]}`);
      out.push(`  ${t.fix}: ${f.fix[lang]}`);
      if (f.where?.length) out.push(`  ${t.where}: ${f.where.join(' | ')}`);
      out.push(`  ${t.rule}: ${f.rules.map((x) => `${x.name} ${x.url}`).join(' ; ')}`);
      out.push('');
    }
  }
  const passed = run.results.filter((r) => r.findings.length === 0 && !r.error);
  if (passed.length) out.push(paint('32', `${t.passed}: ${passed.map((r) => r.check.title[lang]).join(' · ')}`));
  for (const r of run.results.filter((x) => x.error)) out.push(`${t.error} ${r.check.id}: ${r.error}`);
  const notes = [...run.ctx.notes.map((n) => n[lang]), ...(opts.offline ? [t.offline] : [])];
  if (notes.length) {
    out.push('');
    out.push(`${t.notes}:`);
    for (const n of notes) out.push(`  - ${n}`);
  }
  out.push('');
  out.push(t.disclaimer);
  return out.join('\n');
}

export function formatJson(run: RunResult): string {
  return JSON.stringify(
    {
      project: path.basename(run.ctx.root),
      configSource: run.ctx.configSource,
      summary: countByRisk(run.results),
      checks: run.results.map((r) => ({
        id: r.check.id,
        title: r.check.title,
        store: r.check.store,
        passed: r.findings.length === 0 && !r.error,
        error: r.error,
        findings: r.findings,
      })),
      notes: run.ctx.notes,
    },
    null,
    2,
  );
}
