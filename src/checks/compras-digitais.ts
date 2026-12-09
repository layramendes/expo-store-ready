import { anySource, grep, hasDep } from '../project.js';
import { RULES } from '../rules.js';
import type { Check, Finding } from '../types.js';

const IAP_LIBS = ['react-native-iap', 'react-native-purchases', 'expo-iap', 'expo-in-app-purchases'];
const EXTERNAL_CHECKOUT_LIBS = ['@stripe/stripe-react-native', '@mercadopago/sdk-react', 'react-native-mercadopago-px'];
const EXTERNAL_CHECKOUT_URL =
  /(buy\.stripe\.com|checkout\.stripe\.com|billing\.stripe\.com|mpago\.la|mercadopago\.com(\.br)?\/checkout|asaas\.com\/c\/|pay\.hotmart\.com|pay\.kiwify\.com(\.br)?|checkout\.pagar\.me)/i;

export const comprasDigitais: Check = {
  id: 'compras-digitais',
  title: { pt: 'Compra de conteúdo digital fora da loja', en: 'Digital purchases outside the store' },
  store: 'ambas',
  rules: [RULES.apple_3_1_1, RULES.google_payments],
  run(ctx) {
    const findings: Finding[] = [];
    const iap = hasDep(ctx, ...IAP_LIBS);
    const extDep = hasDep(ctx, ...EXTERNAL_CHECKOUT_LIBS);
    const extHits = grep(ctx, EXTERNAL_CHECKOUT_URL, 5).map((h) => h.where);
    const where = [...(extDep ? [`package.json (${extDep})`] : []), ...extHits];

    if (where.length > 0 && !iap) {
      findings.push({
        checkId: this.id,
        risk: 'alto',
        store: 'ambas',
        title: { pt: 'Pagamento externo sem compra pela loja', en: 'External payment without in-app purchase' },
        detail: {
          pt: 'O app leva para um pagamento fora da loja (Stripe, Mercado Pago, Asaas, Hotmart ou similar) e não tem compra dentro do app. Se o que é vendido é digital (assinatura, recurso premium, conteúdo), a Apple e o Google exigem a compra pela loja. Produto físico e serviço feito fora do app podem usar outro meio.',
          en: 'The app sends users to a payment outside the store (Stripe, Mercado Pago, Asaas, Hotmart or similar) and has no in-app purchase. If what is sold is digital (subscription, premium feature, content), Apple and Google require store billing. Physical goods and services used outside the app may use other methods.',
        },
        fix: {
          pt: 'Para assinatura ou recurso digital, use a compra da loja (ex.: RevenueCat com react-native-purchases). Na Apple, só a vitrine dos EUA aceita botão ou link para pagar fora; nas outras, esconda o link no iOS. Se vende algo físico ou presencial, explique isso nas notas para o revisor.',
          en: 'For subscriptions or digital features, use store billing (e.g. RevenueCat with react-native-purchases). On Apple, only the US storefront allows buttons or links to pay elsewhere; hide the link on iOS for other storefronts. If you sell physical or in-person goods, say so in the review notes.',
        },
        rules: [RULES.apple_3_1_1, RULES.google_payments],
        where,
      });
    }

    if (iap && !anySource(ctx, /restore(Purchases|Transactions|Completed)?\s*\(|restaurar\s+compras|restore purchases|getAvailablePurchases|restorePurchases/i)) {
      findings.push({
        checkId: this.id,
        risk: 'medio',
        store: 'apple',
        title: { pt: 'Sem botão "Restaurar compras"', en: 'No "Restore purchases" button' },
        detail: {
          pt: `O app usa ${iap}, mas não achei a função de restaurar compras. A Apple pede um jeito de restaurar compras que podem ser restauradas (como assinaturas).`,
          en: `The app uses ${iap}, but no restore function was found. Apple requires a way to restore restorable purchases (such as subscriptions).`,
        },
        fix: {
          pt: 'Adicione um botão "Restaurar compras" na tela de planos (ex.: Purchases.restorePurchases() no RevenueCat).',
          en: 'Add a "Restore purchases" button on the plans screen (e.g. Purchases.restorePurchases() in RevenueCat).',
        },
        rules: [RULES.apple_3_1_1],
        where: [`package.json (${iap})`],
      });
    }
    return findings;
  },
};
