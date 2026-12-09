import { RULES } from '../rules.js';
import type { Check } from '../types.js';
import { accountCreationSignals, hasAccountDeletion, hasAppleLogin, socialLoginSignals } from './signals.js';

export const exclusaoConta: Check = {
  id: 'exclusao-conta',
  title: { pt: 'Exclusão de conta dentro do app', en: 'In-app account deletion' },
  store: 'ambas',
  rules: [RULES.apple_5_1_1_v, RULES.google_account_deletion],
  run(ctx) {
    const signals = accountCreationSignals(ctx);
    if (signals.length === 0 || hasAccountDeletion(ctx)) return [];
    return [
      {
        checkId: this.id,
        risk: 'alto',
        store: 'ambas',
        title: { pt: 'O app cria conta, mas não deixa excluir', en: 'The app creates accounts but cannot delete them' },
        detail: {
          pt: 'Achei criação de conta ou login, mas nenhum fluxo de exclusão de conta no código. A Apple e o Google exigem que a pessoa consiga excluir a conta pelo próprio app; o Google também pede um link na web.',
          en: 'Found account creation or sign-in, but no account deletion flow in the code. Apple and Google require users to delete their account from inside the app; Google also requires a web link.',
        },
        fix: {
          pt: 'Crie em Configurações um botão "Excluir minha conta" que apaga a conta e os dados (ex.: uma função no servidor que chama auth.admin.deleteUser no Supabase). Publique também uma página na web para pedir a exclusão e cadastre o link no Play Console.',
          en: 'Add a "Delete my account" button in Settings that deletes the account and its data (e.g. a server function calling auth.admin.deleteUser in Supabase). Also publish a web page to request deletion and add its link in Play Console.',
        },
        rules: [RULES.apple_5_1_1_v, RULES.google_account_deletion],
        where: signals,
      },
    ];
  },
};

export const loginApple: Check = {
  id: 'login-apple',
  title: { pt: 'Login social sem opção equivalente (Apple)', en: 'Social login without an equivalent option (Apple)' },
  store: 'apple',
  rules: [RULES.apple_4_8],
  run(ctx) {
    const signals = socialLoginSignals(ctx);
    if (signals.length === 0 || hasAppleLogin(ctx)) return [];
    return [
      {
        checkId: this.id,
        risk: 'alto',
        store: 'apple',
        title: { pt: 'Login com Google/Facebook sem "Entrar com a Apple"', en: 'Google/Facebook login without "Sign in with Apple"' },
        detail: {
          pt: 'O app usa login de terceiros para a conta principal. A regra 4.8 pede também uma opção equivalente que colete só nome e e-mail, permita esconder o e-mail e não rastreie para anúncios. "Entrar com a Apple" cumpre isso.',
          en: 'The app uses a third-party login for the primary account. Guideline 4.8 also requires an equivalent option that collects only name and email, lets users hide their email and does not track for ads. "Sign in with Apple" meets this.',
        },
        fix: {
          pt: 'Instale expo-apple-authentication e mostre o botão "Entrar com a Apple" junto dos outros no iOS (no Supabase: signInWithIdToken com provider "apple"). Exceções: só login próprio da empresa, app corporativo ou educacional com conta existente, ou cliente de um serviço de terceiros.',
          en: 'Install expo-apple-authentication and show the "Sign in with Apple" button next to the others on iOS (in Supabase: signInWithIdToken with provider "apple"). Exceptions: company-only login, enterprise or education app with an existing account, or a client for a third-party service.',
        },
        rules: [RULES.apple_4_8],
        where: signals,
      },
    ];
  },
};
