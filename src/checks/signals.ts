import { anySource, grep, hasDep } from '../project.js';
import type { ProjectContext } from '../types.js';

/** Sinais de que o app cria contas. Devolve onde foi visto. */
export function accountCreationSignals(ctx: ProjectContext): string[] {
  const out: string[] = [];
  const dep = hasDep(
    ctx,
    '@clerk/clerk-expo',
    '@react-native-firebase/auth',
    'aws-amplify',
    '@aws-amplify/auth',
    'react-native-auth0',
  );
  if (dep) out.push(`package.json (${dep})`);
  const hits = grep(
    ctx,
    /\.auth\.signUp\s*\(|createUserWithEmailAndPassword|signInWithOAuth\s*\(|signInWithIdToken\s*\(|signInWithCredential\s*\(|\bsignUp\s*\(\s*\{|["'`](criar conta|cadastre-se|create account|sign up)["'`]/i,
    5,
  );
  out.push(...hits.map((h) => h.where));
  return out;
}

export function hasAccountDeletion(ctx: ProjectContext): boolean {
  return anySource(
    ctx,
    /delete[\s_-]?(my[\s_-])?account|deleteAccount|deleteUser\s*\(|admin\.deleteUser|user\.delete\s*\(|delete_user|excluir[\s_-]?(minha[\s_-])?conta|apagar[\s_-]?(minha[\s_-])?conta|eliminar[\s_-]?cuenta/i,
  );
}

const SOCIAL_PROVIDERS = /provider\s*:\s*["'`](google|facebook|twitter|github|linkedin|linkedin_oidc|discord|azure|x)["'`]/i;

export function socialLoginSignals(ctx: ProjectContext): string[] {
  const out: string[] = [];
  const dep = hasDep(ctx, '@react-native-google-signin/google-signin', 'react-native-fbsdk-next', '@react-native-seoul/kakao-login');
  if (dep) out.push(`package.json (${dep})`);
  const hits = grep(
    ctx,
    new RegExp(
      `${SOCIAL_PROVIDERS.source}|expo-auth-session/providers/(google|facebook)|GoogleAuthProvider|FacebookAuthProvider|TwitterAuthProvider|GoogleSignin\\.signIn`,
      'i',
    ),
    5,
  );
  out.push(...hits.map((h) => h.where));
  return out;
}

export function hasAppleLogin(ctx: ProjectContext): boolean {
  if (hasDep(ctx, 'expo-apple-authentication', '@invertase/react-native-apple-authentication')) return true;
  return anySource(ctx, /provider\s*:\s*["'`]apple["'`]|OAuthProvider\(\s*["'`]apple\.com["'`]|AppleAuthentication\./);
}
