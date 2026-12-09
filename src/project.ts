import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ProjectContext, SourceFile, Txt } from './types.js';

const SOURCE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.expo', 'dist', 'build', 'web-build', 'coverage',
  'ios', 'android', '.next', '.turbo', 'Pods', '__tests__', '__mocks__',
]);
const MAX_FILE_BYTES = 512 * 1024;
const MAX_FILES = 5000;

async function readJson(file: string): Promise<any | undefined> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return undefined;
  }
}

async function readText(file: string): Promise<string | undefined> {
  try {
    return await fs.readFile(file, 'utf8');
  } catch {
    return undefined;
  }
}

function isTestFile(name: string): boolean {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(name);
}

async function walk(root: string, dir: string, out: SourceFile[]): Promise<void> {
  if (out.length >= MAX_FILES) return;
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (out.length >= MAX_FILES) return;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (IGNORED_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      await walk(root, full, out);
    } else if (e.isFile()) {
      const ext = path.extname(e.name);
      if (!SOURCE_EXT.has(ext) || isTestFile(e.name)) continue;
      if (/^(babel|metro|jest|eslint|prettier|tailwind)\.config\./.test(e.name)) continue;
      const stat = await fs.stat(full);
      if (stat.size > MAX_FILE_BYTES) continue;
      out.push({ path: path.relative(root, full), content: await fs.readFile(full, 'utf8') });
    }
  }
}

export interface LoadOptions {
  /** JSON já resolvido (saída de `npx expo config --json`). */
  configFile?: string;
}

export async function loadProject(rootArg: string, opts: LoadOptions = {}): Promise<ProjectContext> {
  const root = path.resolve(rootArg);
  const stat = await fs.stat(root).catch(() => undefined);
  if (!stat?.isDirectory()) {
    throw new Error(`Pasta não encontrada / folder not found: ${root}`);
  }
  const notes: Txt[] = [];
  const pkg = (await readJson(path.join(root, 'package.json'))) ?? {};
  if (!pkg.name && !pkg.dependencies) {
    notes.push({
      pt: 'Não achei package.json: as checagens que dependem das bibliotecas ficam incompletas.',
      en: 'No package.json found: checks that depend on libraries will be incomplete.',
    });
  }
  const deps: Record<string, string> = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };

  let expo: Record<string, any> = {};
  let configSource: ProjectContext['configSource'] = 'nenhuma';
  if (opts.configFile) {
    const resolved = await readJson(path.resolve(opts.configFile));
    if (!resolved) throw new Error(`Não consegui ler / could not read: ${opts.configFile}`);
    expo = resolved.expo ?? resolved.exp ?? resolved;
    configSource = 'config-resolvida';
  } else {
    const appJson = await readJson(path.join(root, 'app.json'));
    if (appJson) {
      expo = appJson.expo ?? appJson;
      configSource = 'app.json';
    }
    const dynamic = ['app.config.js', 'app.config.ts', 'app.config.mjs', 'app.config.cjs'];
    for (const f of dynamic) {
      if (await readText(path.join(root, f)) !== undefined) {
        notes.push({
          pt: `Achei ${f}: ele não é executado por segurança. Para a leitura completa, rode "npx expo config --json > expo-config.json" e use --config expo-config.json.`,
          en: `Found ${f}: it is not executed for safety. For a full read, run "npx expo config --json > expo-config.json" and pass --config expo-config.json.`,
        });
        break;
      }
    }
  }
  if (configSource === 'nenhuma') {
    notes.push({
      pt: 'Não achei app.json: as checagens de configuração ficam incompletas.',
      en: 'No app.json found: configuration checks will be incomplete.',
    });
  }

  const sourceFiles: SourceFile[] = [];
  await walk(root, root, sourceFiles);

  const androidManifest = await readText(path.join(root, 'android/app/src/main/AndroidManifest.xml'));
  const androidBuildGradle =
    (await readText(path.join(root, 'android/app/build.gradle'))) ??
    (await readText(path.join(root, 'android/build.gradle')));

  return { root, expo, configSource, pkg, deps, sourceFiles, androidManifest, androidBuildGradle, notes };
}

/** Procura um padrão em todos os arquivos de código e devolve "arquivo:linha". */
export function grep(ctx: ProjectContext, re: RegExp, limit = 20): { where: string; line: string }[] {
  const out: { where: string; line: string }[] = [];
  const flags = re.flags.replace('g', '');
  const single = new RegExp(re.source, flags);
  for (const f of ctx.sourceFiles) {
    const lines = f.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (single.test(lines[i])) {
        out.push({ where: `${f.path}:${i + 1}`, line: lines[i].trim() });
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

export function anySource(ctx: ProjectContext, re: RegExp): boolean {
  const single = new RegExp(re.source, re.flags.replace('g', ''));
  return ctx.sourceFiles.some((f) => single.test(f.content));
}

export function hasDep(ctx: ProjectContext, ...names: string[]): string | undefined {
  return names.find((n) => n in ctx.deps);
}

/** Opções de um plugin no app.json: plugins: ["nome"] ou [["nome", {...}]]. */
export function pluginOptions(ctx: ProjectContext, name: string): Record<string, any> | null | undefined {
  const plugins: any[] = Array.isArray(ctx.expo.plugins) ? ctx.expo.plugins : [];
  for (const p of plugins) {
    if (p === name) return null;
    if (Array.isArray(p) && p[0] === name) return (p[1] ?? null) as Record<string, any> | null;
  }
  return undefined;
}
