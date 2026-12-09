export type Risk = 'alto' | 'medio' | 'baixo';
export type Store = 'apple' | 'google' | 'ambas';
export type Lang = 'pt' | 'en';

/** Texto nas duas línguas. */
export interface Txt {
  pt: string;
  en: string;
}

export interface Rule {
  /** Ex.: "Apple 5.1.1(ii)" ou "Google Play: Política de Dados do Usuário" */
  name: string;
  url: string;
}

export interface Finding {
  checkId: string;
  risk: Risk;
  store: Store;
  title: Txt;
  detail: Txt;
  fix: Txt;
  rules: Rule[];
  /** Arquivo e linha onde o problema foi visto, quando houver. */
  where?: string[];
}

export interface SourceFile {
  /** Caminho relativo à raiz do projeto. */
  path: string;
  content: string;
}

export interface ProjectContext {
  root: string;
  /** Objeto "expo" do app.json (ou config resolvida). */
  expo: Record<string, any>;
  configSource: 'app.json' | 'config-resolvida' | 'nenhuma';
  pkg: Record<string, any>;
  deps: Record<string, string>;
  sourceFiles: SourceFile[];
  androidManifest?: string;
  androidBuildGradle?: string;
  /** Avisos sobre o que não deu para ler. */
  notes: Txt[];
}

export interface CheckOptions {
  offline: boolean;
  timeoutMs: number;
  /** Permite trocar o fetch nos testes. */
  fetchImpl?: typeof fetch;
}

export interface Check {
  id: string;
  title: Txt;
  store: Store;
  rules: Rule[];
  run(ctx: ProjectContext, opts: CheckOptions): Finding[] | Promise<Finding[]>;
}

export interface CheckResult {
  check: Check;
  findings: Finding[];
  error?: string;
}
