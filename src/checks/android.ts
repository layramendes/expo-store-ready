import { hasDep, pluginOptions } from '../project.js';
import { RULES } from '../rules.js';
import type { Check, Finding, ProjectContext, Risk, Rule, Txt } from '../types.js';

interface SensitivePermission {
  risk: Risk;
  rule: Rule;
  why: Txt;
}

const SMS_CALL: SensitivePermission = {
  risk: 'alto',
  rule: RULES.google_sensitive_permissions,
  why: {
    pt: 'SMS e registro de chamadas são restritos a apps padrão de SMS/telefone ou exceções aprovadas no formulário de declaração.',
    en: 'SMS and Call Log are restricted to default SMS/phone apps or exceptions approved through the declaration form.',
  },
};

export const SENSITIVE: Record<string, SensitivePermission> = {
  READ_SMS: SMS_CALL,
  SEND_SMS: SMS_CALL,
  RECEIVE_SMS: SMS_CALL,
  RECEIVE_MMS: SMS_CALL,
  RECEIVE_WAP_PUSH: SMS_CALL,
  READ_CALL_LOG: SMS_CALL,
  WRITE_CALL_LOG: SMS_CALL,
  PROCESS_OUTGOING_CALLS: SMS_CALL,
  MANAGE_EXTERNAL_STORAGE: {
    risk: 'alto',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Acesso a todos os arquivos só é aceito quando é a função principal do app (ex.: gerenciador de arquivos).', en: 'All files access is only allowed when it is the core purpose (e.g. a file manager).' },
  },
  QUERY_ALL_PACKAGES: {
    risk: 'alto',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Ver todos os apps instalados exige justificativa aprovada no Play Console.', en: 'Seeing all installed apps requires an approved justification in Play Console.' },
  },
  REQUEST_INSTALL_PACKAGES: {
    risk: 'alto',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Instalar outros apps só é aceito para poucos casos de uso declarados.', en: 'Installing other apps is only allowed for a few declared use cases.' },
  },
  ACCESS_BACKGROUND_LOCATION: {
    risk: 'alto',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Localização em segundo plano exige declaração, vídeo da função e aviso claro na tela.', en: 'Background location requires a declaration, a video of the feature and a prominent disclosure.' },
  },
  BIND_ACCESSIBILITY_SERVICE: {
    risk: 'alto',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Serviço de acessibilidade só é aceito para ajudar pessoas com deficiência ou casos declarados.', en: 'Accessibility services are only allowed to help people with disabilities or for declared cases.' },
  },
  READ_MEDIA_IMAGES: {
    risk: 'medio',
    rule: RULES.google_photo_video,
    why: { pt: 'Acesso amplo a fotos só é aceito quando é função central; para uso pontual, o Google pede o seletor de fotos do sistema.', en: 'Broad photo access is only allowed for core use; for occasional use, Google requires the system photo picker.' },
  },
  READ_MEDIA_VIDEO: {
    risk: 'medio',
    rule: RULES.google_photo_video,
    why: { pt: 'Acesso amplo a vídeos só é aceito quando é função central; para uso pontual, use o seletor do sistema.', en: 'Broad video access is only allowed for core use; for occasional use, use the system picker.' },
  },
  USE_EXACT_ALARM: {
    risk: 'medio',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'USE_EXACT_ALARM é só para apps de despertador, timer ou calendário.', en: 'USE_EXACT_ALARM is only for alarm clock, timer or calendar apps.' },
  },
  READ_PHONE_NUMBERS: {
    risk: 'medio',
    rule: RULES.google_sensitive_permissions,
    why: { pt: 'Ler o número do telefone é dado sensível e precisa de justificativa clara.', en: 'Reading the phone number is sensitive data and needs a clear justification.' },
  },
};

function normalize(p: string): string {
  return p.replace(/^android\.permission\./, '').trim();
}

export function declaredAndroidPermissions(ctx: ProjectContext): { name: string; where: string }[] {
  const blocked = new Set<string>((ctx.expo.android?.blockedPermissions ?? []).map((p: string) => normalize(String(p))));
  const out = new Map<string, string>();
  for (const p of ctx.expo.android?.permissions ?? []) out.set(normalize(String(p)), 'app.json');
  if (ctx.androidManifest) {
    for (const m of ctx.androidManifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)) {
      const n = normalize(m[1]);
      if (!out.has(n)) out.set(n, 'android/app/src/main/AndroidManifest.xml');
    }
  }
  if (pluginOptions(ctx, 'expo-location')?.isAndroidBackgroundLocationEnabled === true) {
    out.set('ACCESS_BACKGROUND_LOCATION', 'app.json (expo-location: isAndroidBackgroundLocationEnabled)');
  }
  return [...out.entries()].filter(([n]) => !blocked.has(n)).map(([name, where]) => ({ name, where }));
}

export const permissoesAndroid: Check = {
  id: 'permissoes-android',
  title: { pt: 'Permissões sensíveis no Android', en: 'Sensitive Android permissions' },
  store: 'google',
  rules: [RULES.google_sensitive_permissions, RULES.google_photo_video],
  run(ctx) {
    const findings: Finding[] = [];
    for (const { name, where } of declaredAndroidPermissions(ctx)) {
      const fgs = /^FOREGROUND_SERVICE_[A-Z_]+$/.test(name);
      const s = SENSITIVE[name];
      if (!s && !fgs) continue;
      const why = s?.why ?? {
        pt: 'Serviço em primeiro plano com tipo específico exige declaração do tipo e vídeo no Play Console.',
        en: 'A typed foreground service requires declaring the type and a video in Play Console.',
      };
      findings.push({
        checkId: this.id,
        risk: s?.risk ?? 'medio',
        store: 'google',
        title: { pt: `Permissão sensível: ${name}`, en: `Sensitive permission: ${name}` },
        detail: why,
        fix: {
          pt: `Se o app não precisa dela, tire de android.permissions ou coloque em android.blockedPermissions no app.json (bibliotecas podem adicioná-la sozinhas). Se precisa, preencha a declaração no Play Console e explique na tela por que pede.`,
          en: `If the app does not need it, remove it from android.permissions or add it to android.blockedPermissions in app.json (libraries may add it on their own). If it does, fill in the Play Console declaration and explain on screen why you ask.`,
        },
        rules: [s?.rule ?? RULES.google_sensitive_permissions],
        where: [where],
      });
    }
    if (hasDep(ctx, 'expo-media-library') && !findings.some((f) => /READ_MEDIA_(IMAGES|VIDEO)/.test(f.title.en))) {
      findings.push({
        checkId: this.id,
        risk: 'baixo',
        store: 'google',
        title: { pt: 'Confirme as permissões de fotos no build final', en: 'Confirm photo permissions in the final build' },
        detail: {
          pt: 'expo-media-library pode acrescentar permissões de fotos e vídeos ao manifesto final, que este app.json não mostra.',
          en: 'expo-media-library may add photo and video permissions to the final manifest, which this app.json does not show.',
        },
        fix: {
          pt: 'Rode "npx expo prebuild --platform android" e confira o AndroidManifest.xml gerado antes de enviar.',
          en: 'Run "npx expo prebuild --platform android" and review the generated AndroidManifest.xml before submitting.',
        },
        rules: [RULES.google_photo_video],
        where: ['package.json (expo-media-library)'],
      });
    }
    return findings;
  },
};

export const REQUIRED_TARGET_SDK = 36;
/** Primeira versão do Expo SDK que mira o Android 16 (API 36), conforme o changelog do SDK 54. */
export const FIRST_EXPO_SDK_TARGETING_36 = 54;

export function detectTargetSdk(ctx: ProjectContext): { value?: number; source: string; expoSdk?: number } {
  const props = pluginOptions(ctx, 'expo-build-properties');
  const explicit = props?.android?.targetSdkVersion;
  if (typeof explicit === 'number') return { value: explicit, source: 'app.json (expo-build-properties)' };
  if (ctx.androidBuildGradle) {
    const m = ctx.androidBuildGradle.match(/targetSdk(?:Version)?\s*[=:]?\s*(\d{2})\b/);
    if (m) return { value: Number(m[1]), source: 'android/app/build.gradle' };
  }
  const expoRange = ctx.deps['expo'];
  const sdk = expoRange ? Number((expoRange.match(/(\d+)\./) ?? [])[1]) : NaN;
  if (Number.isFinite(sdk)) return { source: `package.json (expo ${expoRange})`, expoSdk: sdk };
  return { source: 'desconhecido / unknown' };
}

export const targetSdkAndroid: Check = {
  id: 'target-sdk-android',
  title: { pt: 'Versão mínima do Android exigida (target SDK)', en: 'Required Android target API level' },
  store: 'google',
  rules: [RULES.google_target_sdk],
  run(ctx) {
    const t = detectTargetSdk(ctx);
    const rule = [RULES.google_target_sdk];
    const fix: Txt = {
      pt: `Atualize para o Expo SDK ${FIRST_EXPO_SDK_TARGETING_36} ou mais novo, ou defina android.targetSdkVersion: ${REQUIRED_TARGET_SDK} no plugin expo-build-properties, e teste o app no Android 16 (tela de ponta a ponta).`,
      en: `Upgrade to Expo SDK ${FIRST_EXPO_SDK_TARGETING_36} or newer, or set android.targetSdkVersion: ${REQUIRED_TARGET_SDK} in the expo-build-properties plugin, and test on Android 16 (edge-to-edge).`,
    };
    if (t.value !== undefined) {
      if (t.value >= REQUIRED_TARGET_SDK) return [];
      return [
        {
          checkId: this.id,
          risk: 'alto',
          store: 'google',
          title: { pt: `Target SDK ${t.value}: o Google pede ${REQUIRED_TARGET_SDK}`, en: `Target SDK ${t.value}: Google requires ${REQUIRED_TARGET_SDK}` },
          detail: {
            pt: `Desde 31/08/2026, apps novos e atualizações no Google Play precisam mirar o Android 16 (API ${REQUIRED_TARGET_SDK}). O envio com ${t.value} é bloqueado no Play Console.`,
            en: `Since 31 Aug 2026, new apps and updates on Google Play must target Android 16 (API ${REQUIRED_TARGET_SDK}). Uploading with ${t.value} is blocked in Play Console.`,
          },
          fix,
          rules: rule,
          where: [t.source],
        },
      ];
    }
    if (t.expoSdk !== undefined) {
      if (t.expoSdk >= FIRST_EXPO_SDK_TARGETING_36) return [];
      return [
        {
          checkId: this.id,
          risk: 'alto',
          store: 'google',
          title: { pt: `Expo SDK ${t.expoSdk} mira um Android antigo`, en: `Expo SDK ${t.expoSdk} targets an old Android` },
          detail: {
            pt: `O Expo passou a mirar o Android 16 (API ${REQUIRED_TARGET_SDK}) no SDK ${FIRST_EXPO_SDK_TARGETING_36}. Com o SDK ${t.expoSdk}, o build sai abaixo do exigido pelo Google desde 31/08/2026.`,
            en: `Expo started targeting Android 16 (API ${REQUIRED_TARGET_SDK}) in SDK ${FIRST_EXPO_SDK_TARGETING_36}. With SDK ${t.expoSdk}, the build is below what Google requires since 31 Aug 2026.`,
          },
          fix,
          rules: rule,
          where: [t.source],
        },
      ];
    }
    return [
      {
        checkId: this.id,
        risk: 'baixo',
        store: 'google',
        title: { pt: 'Não consegui descobrir o target SDK', en: 'Could not detect the target SDK' },
        detail: {
          pt: `Confirme no build que o target SDK é ${REQUIRED_TARGET_SDK} ou maior.`,
          en: `Confirm in the build that the target SDK is ${REQUIRED_TARGET_SDK} or higher.`,
        },
        fix,
        rules: rule,
      },
    ];
  },
};
