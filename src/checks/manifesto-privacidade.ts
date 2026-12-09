import { hasDep } from '../project.js';
import { RULES } from '../rules.js';
import type { Check, Finding } from '../types.js';

/**
 * Bibliotecas conhecidas por usar APIs com "motivo obrigatório" além das que o
 * React Native já declara (UserDefaults, FileTimestamp, SystemBootTime).
 * Lista curta de propósito: só entra o que é bem documentado.
 */
export const EXTRA_CATEGORIES: Record<string, string[]> = {
  'react-native-device-info': ['NSPrivacyAccessedAPICategoryDiskSpace', 'NSPrivacyAccessedAPICategorySystemBootTime'],
  'react-native-fs': ['NSPrivacyAccessedAPICategoryFileTimestamp', 'NSPrivacyAccessedAPICategoryDiskSpace'],
};

export const manifestoPrivacidade: Check = {
  id: 'manifesto-privacidade',
  title: { pt: 'Manifesto de privacidade da Apple', en: 'Apple privacy manifest' },
  store: 'apple',
  rules: [RULES.apple_required_reason],
  run(ctx) {
    const manifest = ctx.expo.ios?.privacyManifests;
    const declared = new Set<string>(
      Array.isArray(manifest?.NSPrivacyAccessedAPITypes)
        ? manifest.NSPrivacyAccessedAPITypes.map((t: any) => t?.NSPrivacyAccessedAPIType).filter(Boolean)
        : [],
    );

    const missing: { lib: string; cat: string }[] = [];
    for (const [lib, cats] of Object.entries(EXTRA_CATEGORIES)) {
      if (!hasDep(ctx, lib)) continue;
      for (const cat of cats) if (!declared.has(cat)) missing.push({ lib, cat });
    }

    const findings: Finding[] = [];
    if (missing.length > 0) {
      const list = missing.map((m) => `${m.cat} (${m.lib})`).join(', ');
      findings.push({
        checkId: this.id,
        risk: 'medio',
        store: 'apple',
        title: { pt: 'Manifesto de privacidade incompleto', en: 'Incomplete privacy manifest' },
        detail: {
          pt: `Bibliotecas do projeto usam APIs que a Apple obriga a justificar, e o app.json não declara: ${list}. O envio pode ser barrado com o aviso ITMS-91053.`,
          en: `Project libraries use APIs that Apple requires you to justify, and app.json does not declare them: ${list}. The upload can be blocked with ITMS-91053.`,
        },
        fix: {
          pt: 'Adicione em app.json, dentro de ios.privacyManifests.NSPrivacyAccessedAPITypes, cada categoria com o motivo que se aplica ao seu uso (veja a lista de motivos na regra citada).',
          en: 'Add each category under ios.privacyManifests.NSPrivacyAccessedAPITypes in app.json, with the reason that matches your use (see the reason list in the cited rule).',
        },
        rules: [RULES.apple_required_reason],
        where: ['app.json'],
      });
    } else if (!manifest) {
      findings.push({
        checkId: this.id,
        risk: 'baixo',
        store: 'apple',
        title: { pt: 'Sem manifesto de privacidade no app.json', en: 'No privacy manifest in app.json' },
        detail: {
          pt: 'O app.json não tem ios.privacyManifests. O React Native já declara o básico, mas outras bibliotecas podem exigir mais.',
          en: 'app.json has no ios.privacyManifests. React Native declares the basics, but other libraries may need more.',
        },
        fix: {
          pt: 'Antes de enviar, gere o relatório de privacidade no Xcode (Product > Archive > Generate Privacy Report) e declare em ios.privacyManifests o que faltar.',
          en: 'Before submitting, generate the privacy report in Xcode (Product > Archive > Generate Privacy Report) and declare anything missing under ios.privacyManifests.',
        },
        rules: [RULES.apple_required_reason],
        where: ['app.json'],
      });
    }
    return findings;
  },
};
