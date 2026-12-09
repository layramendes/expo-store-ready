#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { ALL_CHECKS } from './checks/index.js';
import { formatJson, formatText } from './report.js';
import { countByRisk, runChecks } from './run.js';
import type { Lang } from './types.js';

const HELP = `expo-store-ready [pasta-do-app] [opções]

Acha no projeto Expo/React Native os motivos de recusa mais comuns da App Store e do Google Play.
Finds the most common App Store and Google Play rejection reasons in an Expo/React Native project.

Opções / options:
  --lang pt|en        idioma da saída / output language (padrão/default: pt)
  --json              saída em JSON / JSON output
  --offline           não testa links na internet / do not test links online
  --config <arquivo>  config resolvida (npx expo config --json > arquivo)
  --only <ids>        só estas checagens, separadas por vírgula / only these checks
  --fail-on <nivel>   alto|medio|baixo|nunca: sai com erro a partir deste risco (padrão: alto)
  --list              lista as 10 checagens / list the 10 checks
  -h, --help          ajuda / help
`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      lang: { type: 'string', default: 'pt' },
      json: { type: 'boolean', default: false },
      offline: { type: 'boolean', default: false },
      config: { type: 'string' },
      only: { type: 'string' },
      'fail-on': { type: 'string', default: 'alto' },
      list: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }
  const lang: Lang = values.lang === 'en' ? 'en' : 'pt';
  if (values.list) {
    for (const c of ALL_CHECKS) {
      process.stdout.write(`${c.id.padEnd(24)} ${c.title[lang]}  [${c.rules.map((r) => r.name).join('; ')}]\n`);
    }
    return 0;
  }
  const root = positionals[0] ?? '.';
  const run = await runChecks(root, {
    offline: values.offline,
    configFile: values.config,
    only: values.only?.split(',').map((s) => s.trim()).filter(Boolean),
  });
  process.stdout.write(
    (values.json ? formatJson(run) : formatText(run, lang, { offline: values.offline, color: process.stdout.isTTY })) + '\n',
  );
  const c = countByRisk(run.results);
  const failOn = values['fail-on'];
  if (failOn === 'nunca' || failOn === 'never') return 0;
  if (failOn === 'baixo' || failOn === 'low') return c.alto + c.medio + c.baixo > 0 ? 1 : 0;
  if (failOn === 'medio' || failOn === 'medium') return c.alto + c.medio > 0 ? 1 : 0;
  return c.alto > 0 ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    process.stderr.write(`Erro / error: ${err?.message ?? err}\n`);
    process.exit(2);
  },
);
