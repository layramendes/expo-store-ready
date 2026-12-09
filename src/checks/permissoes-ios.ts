import { hasDep, pluginOptions } from '../project.js';
import { RULES } from '../rules.js';
import type { Check, Finding, ProjectContext } from '../types.js';

interface PermissionNeed {
  key: string;
  /** Chaves alternativas aceitas (ex.: calendário no iOS 17). */
  alt?: string[];
  /** Opção do plugin Expo que preenche a mesma chave. */
  pluginOption?: string;
  what: { pt: string; en: string };
}

/** Bibliotecas que pedem permissão no iOS e a chave do Info.plist que exigem. */
export const PERMISSION_LIBS: Record<string, PermissionNeed[]> = {
  'expo-camera': [{ key: 'NSCameraUsageDescription', pluginOption: 'cameraPermission', what: { pt: 'câmera', en: 'camera' } }],
  'react-native-vision-camera': [{ key: 'NSCameraUsageDescription', pluginOption: 'cameraPermissionText', what: { pt: 'câmera', en: 'camera' } }],
  'expo-image-picker': [
    { key: 'NSPhotoLibraryUsageDescription', pluginOption: 'photosPermission', what: { pt: 'fotos', en: 'photo library' } },
    { key: 'NSCameraUsageDescription', pluginOption: 'cameraPermission', what: { pt: 'câmera', en: 'camera' } },
  ],
  'expo-media-library': [
    { key: 'NSPhotoLibraryUsageDescription', pluginOption: 'photosPermission', what: { pt: 'fotos', en: 'photo library' } },
  ],
  'expo-location': [
    { key: 'NSLocationWhenInUseUsageDescription', pluginOption: 'locationWhenInUsePermission', what: { pt: 'localização', en: 'location' } },
  ],
  'expo-contacts': [{ key: 'NSContactsUsageDescription', pluginOption: 'contactsPermission', what: { pt: 'contatos', en: 'contacts' } }],
  'expo-calendar': [
    {
      key: 'NSCalendarsUsageDescription',
      alt: ['NSCalendarsFullAccessUsageDescription', 'NSCalendarsWriteOnlyAccessUsageDescription'],
      pluginOption: 'calendarPermission',
      what: { pt: 'calendário', en: 'calendar' },
    },
  ],
  'expo-av': [{ key: 'NSMicrophoneUsageDescription', pluginOption: 'microphonePermission', what: { pt: 'microfone', en: 'microphone' } }],
  'expo-audio': [{ key: 'NSMicrophoneUsageDescription', pluginOption: 'microphonePermission', what: { pt: 'microfone', en: 'microphone' } }],
  'expo-local-authentication': [{ key: 'NSFaceIDUsageDescription', pluginOption: 'faceIDPermission', what: { pt: 'Face ID', en: 'Face ID' } }],
  'expo-tracking-transparency': [
    { key: 'NSUserTrackingUsageDescription', pluginOption: 'userTrackingPermission', what: { pt: 'rastreamento (ATT)', en: 'tracking (ATT)' } },
  ],
};

/** Texto genérico, de teste ou o padrão do Expo ("Allow $(PRODUCT_NAME) to access your camera"). */
export function isWeakPurposeString(text: string): string | undefined {
  const t = text.trim();
  if (t.length === 0) return 'vazio / empty';
  if (/\$\(PRODUCT_NAME\)/.test(t) && /^allow\b/i.test(t)) return 'texto padrão do Expo / Expo default text';
  if (/\b(todo|lorem|placeholder|test(e|ing)?|xxx+|fixme)\b/i.test(t)) return 'texto de teste / test text';
  if (t.length < 30) return 'curto demais, não explica o uso / too short, does not explain the use';
  // Frase curta sem nenhuma palavra de propósito ("para", "to", "for"...) não explica o uso.
  if (t.length < 60 && !/\b(para|pra|porque|assim|to|for|so|because|when|quando)\b/i.test(t)) {
    return 'não diz para quê / does not say what for';
  }
  return undefined;
}

function infoPlist(ctx: ProjectContext): Record<string, any> {
  return (ctx.expo.ios && typeof ctx.expo.ios.infoPlist === 'object' ? ctx.expo.ios.infoPlist : {}) as Record<string, any>;
}

export const permissoesIos: Check = {
  id: 'permissoes-ios',
  title: { pt: 'Textos de permissão no iOS', en: 'iOS permission purpose strings' },
  store: 'apple',
  rules: [RULES.apple_5_1_1_ii],
  run(ctx) {
    const findings: Finding[] = [];
    const plist = infoPlist(ctx);
    const seen = new Set<string>();

    for (const [lib, needs] of Object.entries(PERMISSION_LIBS)) {
      if (!hasDep(ctx, lib)) continue;
      const opts = pluginOptions(ctx, lib);
      for (const need of needs) {
        if (seen.has(need.key)) continue;
        const fromPlugin = opts && need.pluginOption ? opts[need.pluginOption] : undefined;
        if (fromPlugin === false) continue; // permissão desligada no plugin
        const keys = [need.key, ...(need.alt ?? [])];
        const fromPlist = keys.map((k) => plist[k]).find((v) => typeof v === 'string');
        const text = typeof fromPlugin === 'string' ? fromPlugin : fromPlist;
        seen.add(need.key);
        if (typeof text !== 'string') {
          findings.push({
            checkId: this.id,
            risk: 'alto',
            store: 'apple',
            title: { pt: `Sem texto de permissão para ${need.what.pt}`, en: `No purpose string for ${need.what.en}` },
            detail: {
              pt: `A biblioteca ${lib} usa ${need.what.pt}, mas o app.json não tem ${need.key}. O Expo coloca um texto padrão genérico, e a Apple recusa textos que não dizem para que o dado é usado.`,
              en: `${lib} uses the ${need.what.en}, but app.json has no ${need.key}. Expo falls back to a generic default, and Apple rejects purpose strings that do not say what the data is used for.`,
            },
            fix: {
              pt: `Em app.json, adicione ios.infoPlist.${need.key} (ou a opção "${need.pluginOption}" do plugin ${lib}) com uma frase que diga o uso real. Ex.: "Usamos a câmera para você fotografar o comprovante e anexar à conta."`,
              en: `In app.json, add ios.infoPlist.${need.key} (or the "${need.pluginOption}" option of the ${lib} plugin) with a sentence that states the real use. E.g. "We use the camera so you can photograph the receipt and attach it to the bill."`,
            },
            rules: [RULES.apple_5_1_1_ii],
            where: ['app.json'],
          });
          continue;
        }
        const weak = isWeakPurposeString(text);
        if (weak) {
          findings.push({
            checkId: this.id,
            risk: 'alto',
            store: 'apple',
            title: { pt: `Texto de permissão fraco para ${need.what.pt}`, en: `Weak purpose string for ${need.what.en}` },
            detail: {
              pt: `${need.key} = "${text}" (${weak}). A Apple pede que o texto explique de forma clara e completa o uso do dado.`,
              en: `${need.key} = "${text}" (${weak}). Apple requires the string to clearly and completely describe the use of the data.`,
            },
            fix: {
              pt: 'Reescreva dizendo o que o app faz com o dado e qual o benefício para a pessoa, em uma frase.',
              en: 'Rewrite it to say what the app does with the data and how it helps the user, in one sentence.',
            },
            rules: [RULES.apple_5_1_1_ii],
            where: ['app.json'],
          });
        }
      }
    }

    // Qualquer outro texto de permissão escrito à mão no Info.plist.
    for (const [key, value] of Object.entries(plist)) {
      if (!/^NS\w+UsageDescription$/.test(key) || seen.has(key) || typeof value !== 'string') continue;
      const weak = isWeakPurposeString(value);
      if (weak) {
        findings.push({
          checkId: this.id,
          risk: 'alto',
          store: 'apple',
          title: { pt: `Texto de permissão fraco em ${key}`, en: `Weak purpose string in ${key}` },
          detail: { pt: `${key} = "${value}" (${weak}).`, en: `${key} = "${value}" (${weak}).` },
          fix: {
            pt: 'Reescreva dizendo o que o app faz com o dado e qual o benefício para a pessoa.',
            en: 'Rewrite it to say what the app does with the data and how it helps the user.',
          },
          rules: [RULES.apple_5_1_1_ii],
          where: ['app.json'],
        });
      }
    }
    return findings;
  },
};
