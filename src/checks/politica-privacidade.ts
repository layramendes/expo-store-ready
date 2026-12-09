import { grep } from '../project.js';
import { RULES } from '../rules.js';
import type { Check, CheckOptions, Finding, ProjectContext } from '../types.js';

const URL_RE = /https?:\/\/[^\s"'`)<>]+/g;
const POLICY_HINT = /privac|privacidade|privacy|politica|policy/i;
const TERMS_HINT = /termos|terms|tos\b|condi/i;

export interface FoundLink {
  url: string;
  where: string;
  kind: 'privacidade' | 'termos';
}

export function findPolicyLinks(ctx: ProjectContext): FoundLink[] {
  const found = new Map<string, FoundLink>();
  const consider = (url: string, where: string) => {
    const clean = url.replace(/[.,;]+$/, '');
    const kind = POLICY_HINT.test(clean) ? 'privacidade' : TERMS_HINT.test(clean) ? 'termos' : undefined;
    if (kind && !found.has(clean)) found.set(clean, { url: clean, where, kind });
  };
  for (const hit of grep(ctx, URL_RE, 500)) {
    for (const m of hit.line.match(URL_RE) ?? []) consider(m, hit.where);
  }
  const configText = JSON.stringify(ctx.expo);
  for (const m of configText.match(URL_RE) ?? []) consider(m, 'app.json');
  return [...found.values()];
}

const PLACEHOLDER_HOST = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.|(www\.)?example\.(com|org)|seusite|yoursite|meusite)/i;

async function checkUrl(url: string, opts: CheckOptions): Promise<string | undefined> {
  const doFetch = opts.fetchImpl ?? fetch;
  const attempt = async (method: 'HEAD' | 'GET') => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs);
    try {
      return await doFetch(url, { method, redirect: 'follow', signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    let res = await attempt('HEAD');
    if (res.status === 405 || res.status === 403 || res.status === 501) res = await attempt('GET');
    if (res.status >= 400) return `HTTP ${res.status}`;
    return undefined;
  } catch (err: any) {
    return err?.name === 'AbortError' ? 'tempo esgotado / timeout' : `erro de rede / network error (${err?.cause?.code ?? err?.message ?? 'desconhecido'})`;
  }
}

export const politicaPrivacidade: Check = {
  id: 'politica-privacidade',
  title: { pt: 'Link da política de privacidade', en: 'Privacy policy link' },
  store: 'ambas',
  rules: [RULES.apple_5_1_1_i, RULES.google_user_data],
  async run(ctx, opts) {
    const links = findPolicyLinks(ctx);
    const findings: Finding[] = [];
    const privacy = links.filter((l) => l.kind === 'privacidade');

    if (privacy.length === 0) {
      findings.push({
        checkId: this.id,
        risk: 'medio',
        store: 'ambas',
        title: { pt: 'Não achei link da política de privacidade no app', en: 'No privacy policy link found in the app' },
        detail: {
          pt: 'A Apple e o Google pedem o link da política tanto na loja quanto dentro do app, em lugar fácil de achar. Não achei nenhum link com "privacidade" ou "privacy" no código nem no app.json.',
          en: 'Apple and Google require the policy link both in the store listing and inside the app, somewhere easy to find. No link containing "privacy" was found in the code or app.json.',
        },
        fix: {
          pt: 'Coloque um item "Política de privacidade" em Configurações (e na tela de cadastro) abrindo a página pública da política. Se o link vem do servidor, ignore este aviso.',
          en: 'Add a "Privacy policy" item in Settings (and on the sign-up screen) that opens the public policy page. If the link comes from your server, ignore this warning.',
        },
        rules: [RULES.apple_5_1_1_i, RULES.google_user_data],
      });
    }

    for (const link of links) {
      const label = link.kind === 'privacidade' ? { pt: 'política de privacidade', en: 'privacy policy' } : { pt: 'termos de uso', en: 'terms of use' };
      if (PLACEHOLDER_HOST.test(link.url)) {
        findings.push({
          checkId: this.id,
          risk: 'alto',
          store: 'ambas',
          title: { pt: `Link de ${label.pt} provisório`, en: `Placeholder ${label.en} link` },
          detail: {
            pt: `${link.url} aponta para um endereço de teste ou de exemplo. O revisor abre o link e ele precisa funcionar.`,
            en: `${link.url} points to a test or example address. The reviewer opens the link and it must work.`,
          },
          fix: { pt: 'Troque pelo endereço público definitivo.', en: 'Replace it with the final public URL.' },
          rules: [RULES.apple_5_1_1_i, RULES.apple_2_1],
          where: [link.where],
        });
        continue;
      }
      if (opts.offline) continue;
      const problem = await checkUrl(link.url, opts);
      if (problem) {
        findings.push({
          checkId: this.id,
          risk: 'alto',
          store: 'ambas',
          title: { pt: `Link de ${label.pt} não abre`, en: `${label.en} link does not open` },
          detail: {
            pt: `${link.url} respondeu: ${problem}. A Apple pede URLs funcionando no envio.`,
            en: `${link.url} returned: ${problem}. Apple requires working URLs at submission.`,
          },
          fix: { pt: 'Publique a página ou corrija o endereço, e teste abrindo pelo celular.', en: 'Publish the page or fix the URL, and test it from a phone.' },
          rules: [RULES.apple_5_1_1_i, RULES.apple_2_1],
          where: [link.where],
        });
      }
    }
    return findings;
  },
};
