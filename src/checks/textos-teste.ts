import { RULES } from '../rules.js';
import type { Check, ProjectContext } from '../types.js';

interface Pattern {
  re: RegExp;
  label: string;
  /** Só conta quando aparece dentro de aspas (texto que a pessoa vê). */
  inString?: boolean;
}

export const PLACEHOLDER_PATTERNS: Pattern[] = [
  { re: /lorem ipsum/i, label: 'lorem ipsum' },
  { re: /Open up App\.(js|tsx?)|Edit app\/(index|\(tabs\)\/index)\.tsx|Welcome to Expo|Change this text and your app will automatically reload/i, label: 'texto do modelo do Expo / Expo template text' },
  { re: /\b(test@test|teste@teste|admin@admin|user@example|fulano@)\S*/i, label: 'e-mail de teste / test email', inString: true },
  { re: /https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+)/i, label: 'endereço local / local address', inString: true },
  { re: /\b(TODO|FIXME|XXX)\b/, label: 'TODO na tela / TODO on screen', inString: true },
  { re: /\b(em breve|coming soon)\b/i, label: '"em breve" / "coming soon"', inString: true },
];

const COMMENT_LINE = /^\s*(\/\/|\*|\/\*)/;
const DEFAULT_NAMES = new Set(['my-app', 'myapp', 'my-expo-app', 'expo-app', 'teste', 'test', 'app']);

function inStringLiteral(line: string, re: RegExp): boolean {
  const m = line.match(re);
  if (!m || m.index === undefined) return false;
  const before = line.slice(0, m.index);
  const quotes = (before.match(/["'`]/g) ?? []).length;
  if (quotes % 2 === 1) return true;
  // texto JSX: >texto TODO<
  return /> *[^<{]*$/.test(before) && /^[^<]*</.test(line.slice(m.index));
}

export function findPlaceholders(ctx: ProjectContext): { where: string; label: string; line: string }[] {
  const out: { where: string; label: string; line: string }[] = [];
  for (const f of ctx.sourceFiles) {
    const lines = f.content.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (COMMENT_LINE.test(line)) return;
      for (const p of PLACEHOLDER_PATTERNS) {
        if (!p.re.test(line)) continue;
        if (p.inString && !inStringLiteral(line, p.re)) continue;
        out.push({ where: `${f.path}:${i + 1}`, label: p.label, line: line.trim() });
        break;
      }
    });
  }
  return out;
}

export const textosTeste: Check = {
  id: 'textos-teste',
  title: { pt: 'Textos de teste e telas inacabadas', en: 'Placeholder text and unfinished screens' },
  store: 'apple',
  rules: [RULES.apple_2_1],
  run(ctx) {
    const hits = findPlaceholders(ctx);
    const name = String(ctx.expo.name ?? '').trim().toLowerCase();
    const where = hits.slice(0, 8).map((h) => `${h.where}  (${h.label})`);
    if (name && DEFAULT_NAMES.has(name)) where.unshift(`app.json  (nome do app "${ctx.expo.name}" / app name)`);
    if (where.length === 0) return [];
    const total = hits.length + (name && DEFAULT_NAMES.has(name) ? 1 : 0);
    return [
      {
        checkId: this.id,
        risk: 'medio',
        store: 'apple',
        title: { pt: `${total} texto(s) de teste ou provisório(s)`, en: `${total} placeholder or temporary text(s)` },
        detail: {
          pt: 'A Apple pede que o app enviado seja a versão final, sem texto provisório, sites vazios ou conteúdo temporário.',
          en: 'Apple requires the submitted app to be final, without placeholder text, empty websites or temporary content.',
        },
        fix: {
          pt: 'Troque cada texto pelo definitivo, tire telas "em breve" do caminho do revisor e use endereços de produção.',
          en: 'Replace each text with the final one, hide "coming soon" screens from the reviewer path and use production URLs.',
        },
        rules: [RULES.apple_2_1],
        where,
      },
    ];
  },
};
