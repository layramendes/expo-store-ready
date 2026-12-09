import { test } from 'node:test';
import assert from 'node:assert/strict';
import { permissoesIos, isWeakPurposeString } from '../src/checks/permissoes-ios.js';
import { manifestoPrivacidade } from '../src/checks/manifesto-privacidade.js';
import { exclusaoConta, loginApple } from '../src/checks/conta.js';
import { politicaPrivacidade } from '../src/checks/politica-privacidade.js';
import { textosTeste } from '../src/checks/textos-teste.js';
import { comprasDigitais } from '../src/checks/compras-digitais.js';
import { conteudoUsuario } from '../src/checks/conteudo-usuario.js';
import { permissoesAndroid, targetSdkAndroid } from '../src/checks/android.js';
import { ALL_CHECKS } from '../src/checks/index.js';
import { runOne } from './helpers.js';

test('são exatamente 10 checagens, cada uma com regra citada', () => {
  assert.equal(ALL_CHECKS.length, 10);
  assert.equal(new Set(ALL_CHECKS.map((c) => c.id)).size, 10);
  for (const c of ALL_CHECKS) {
    assert.ok(c.rules.length > 0, c.id);
    for (const r of c.rules) assert.match(r.url, /^https:\/\/(developer\.apple\.com|support\.google\.com|developer\.android\.com)\//, c.id);
  }
});

// 1. Permissões iOS
test('permissoes-ios: falta texto quando usa expo-camera sem NSCameraUsageDescription', async () => {
  const f = await runOne(permissoesIos, { deps: { 'expo-camera': '~16.0.0' }, appJson: { name: 'X' } });
  assert.equal(f.length, 1);
  assert.equal(f[0].risk, 'alto');
  assert.match(f[0].detail.pt, /NSCameraUsageDescription/);
});

test('permissoes-ios: aceita texto claro via plugin', async () => {
  const f = await runOne(permissoesIos, {
    deps: { 'expo-camera': '~16.0.0' },
    appJson: { plugins: [['expo-camera', { cameraPermission: 'Usamos a câmera para fotografar o comprovante e anexar à conta.' }]] },
  });
  assert.equal(f.length, 0);
});

test('permissoes-ios: plugin com permissão desligada (false) não gera alerta', async () => {
  const f = await runOne(permissoesIos, {
    deps: { 'expo-image-picker': '~16.0.0' },
    appJson: { plugins: [['expo-image-picker', { cameraPermission: false, photosPermission: 'Escolha uma foto da galeria para usar como foto do seu perfil.' }]] },
  });
  assert.equal(f.length, 0);
});

test('permissoes-ios: texto padrão do Expo e textos curtos são fracos', () => {
  assert.ok(isWeakPurposeString('Allow $(PRODUCT_NAME) to access your camera'));
  assert.ok(isWeakPurposeString('Precisamos da câmera'));
  assert.ok(isWeakPurposeString('TODO escrever texto de permissão aqui depois'));
  assert.equal(isWeakPurposeString('Usamos sua localização para mostrar as lojas mais perto de você.'), undefined);
});

test('permissoes-ios: texto fraco escrito à mão no infoPlist', async () => {
  const f = await runOne(permissoesIos, { appJson: { ios: { infoPlist: { NSMicrophoneUsageDescription: 'mic' } } } });
  assert.equal(f.length, 1);
  assert.match(f[0].title.pt, /NSMicrophoneUsageDescription/);
});

// 2. Manifesto de privacidade
test('manifesto-privacidade: médio quando lib exige categoria não declarada', async () => {
  const f = await runOne(manifestoPrivacidade, { deps: { 'react-native-device-info': '^14.0.0' }, appJson: {} });
  assert.equal(f[0].risk, 'medio');
  assert.match(f[0].detail.pt, /DiskSpace/);
});

test('manifesto-privacidade: sem alerta quando categorias declaradas', async () => {
  const f = await runOne(manifestoPrivacidade, {
    deps: { 'react-native-device-info': '^14.0.0' },
    appJson: {
      ios: {
        privacyManifests: {
          NSPrivacyAccessedAPITypes: [
            { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1'] },
            { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
          ],
        },
      },
    },
  });
  assert.equal(f.length, 0);
});

test('manifesto-privacidade: baixo quando não há manifesto nem libs conhecidas', async () => {
  const f = await runOne(manifestoPrivacidade, { appJson: {} });
  assert.equal(f[0].risk, 'baixo');
});

// 3. Exclusão de conta
const SIGNUP = `export async function cadastrar(e, s) { return supabase.auth.signUp({ email: e, password: s }); }`;

test('exclusao-conta: alto quando cria conta e não exclui', async () => {
  const f = await runOne(exclusaoConta, { files: { 'src/auth.ts': SIGNUP } });
  assert.equal(f.length, 1);
  assert.equal(f[0].store, 'ambas');
  assert.ok(f[0].where?.some((w) => w.startsWith('src/auth.ts:1')));
});

test('exclusao-conta: ok quando existe fluxo de excluir conta', async () => {
  const f = await runOne(exclusaoConta, {
    files: { 'src/auth.ts': SIGNUP, 'src/settings.tsx': `<Button title="Excluir minha conta" onPress={deleteAccount} />` },
  });
  assert.equal(f.length, 0);
});

test('exclusao-conta: app sem conta não gera alerta', async () => {
  const f = await runOne(exclusaoConta, { files: { 'App.tsx': 'export default function App() { return null; }' } });
  assert.equal(f.length, 0);
});

// 4. Login com a Apple
test('login-apple: alto com Google e sem Apple', async () => {
  const f = await runOne(loginApple, { files: { 'src/login.ts': `supabase.auth.signInWithOAuth({ provider: 'google' })` } });
  assert.equal(f.length, 1);
  assert.equal(f[0].store, 'apple');
});

test('login-apple: ok com expo-apple-authentication', async () => {
  const f = await runOne(loginApple, {
    deps: { 'expo-apple-authentication': '~7.0.0' },
    files: { 'src/login.ts': `supabase.auth.signInWithOAuth({ provider: 'google' })` },
  });
  assert.equal(f.length, 0);
});

// 5. Política de privacidade
test('politica-privacidade: médio sem link', async () => {
  const f = await runOne(politicaPrivacidade, { files: { 'App.tsx': 'export default () => null' } });
  assert.equal(f.length, 1);
  assert.equal(f[0].risk, 'medio');
});

test('politica-privacidade: alto com link de exemplo', async () => {
  const f = await runOne(politicaPrivacidade, { files: { 'src/s.tsx': `Linking.openURL('https://example.com/privacidade')` } });
  assert.equal(f.length, 1);
  assert.equal(f[0].risk, 'alto');
});

test('politica-privacidade: alto quando o link responde 404 (fetch simulado)', async () => {
  const fakeFetch = (async () => new Response(null, { status: 404 })) as unknown as typeof fetch;
  const f = await runOne(
    politicaPrivacidade,
    { files: { 'src/s.tsx': `Linking.openURL('https://meuapp.com.br/privacidade')` } },
    { offline: false, fetchImpl: fakeFetch },
  );
  assert.equal(f.length, 1);
  assert.match(f[0].detail.pt, /HTTP 404/);
});

test('politica-privacidade: ok quando o link responde 200 (fetch simulado)', async () => {
  const fakeFetch = (async () => new Response(null, { status: 200 })) as unknown as typeof fetch;
  const f = await runOne(
    politicaPrivacidade,
    { files: { 'src/s.tsx': `Linking.openURL('https://meuapp.com.br/privacidade')` } },
    { offline: false, fetchImpl: fakeFetch },
  );
  assert.equal(f.length, 0);
});

// 6. Textos de teste
test('textos-teste: acha lorem ipsum, e-mail de teste e localhost, ignora comentários', async () => {
  const f = await runOne(textosTeste, {
    appJson: { name: 'my-app' },
    files: {
      'src/home.tsx': [
        '// TODO: refatorar depois',
        '<Text>Lorem ipsum dolor sit amet</Text>',
        "const API = 'http://localhost:3000';",
        "const demo = 'test@test.com';",
        '<Text>TODO</Text>',
      ].join('\n'),
    },
  });
  assert.equal(f.length, 1);
  const where = f[0].where!.join('\n');
  assert.match(where, /app\.json/);
  assert.match(where, /home\.tsx:2/);
  assert.match(where, /home\.tsx:3/);
  assert.match(where, /home\.tsx:4/);
  assert.match(where, /home\.tsx:5/);
  assert.doesNotMatch(where, /home\.tsx:1\b/);
});

test('textos-teste: app limpo não gera alerta', async () => {
  const f = await runOne(textosTeste, { appJson: { name: 'Contas da Casa' }, files: { 'App.tsx': '<Text>Bem-vinda</Text>' } });
  assert.equal(f.length, 0);
});

// 7. Compras digitais
test('compras-digitais: alto com link do Stripe e sem compra da loja', async () => {
  const f = await runOne(comprasDigitais, { files: { 'src/plano.tsx': `Linking.openURL('https://buy.stripe.com/abc123')` } });
  assert.equal(f.length, 1);
  assert.equal(f[0].risk, 'alto');
});

test('compras-digitais: médio com RevenueCat e sem restaurar compras', async () => {
  const f = await runOne(comprasDigitais, { deps: { 'react-native-purchases': '^9.0.0' }, files: { 'src/plano.tsx': 'Purchases.purchasePackage(p)' } });
  assert.equal(f.length, 1);
  assert.equal(f[0].risk, 'medio');
});

test('compras-digitais: ok com RevenueCat e restaurar compras', async () => {
  const f = await runOne(comprasDigitais, {
    deps: { 'react-native-purchases': '^9.0.0' },
    files: { 'src/plano.tsx': 'await Purchases.restorePurchases()' },
  });
  assert.equal(f.length, 0);
});

// 8. Conteúdo de usuários
test('conteudo-usuario: alto quando insere comentários sem denúncia/bloqueio', async () => {
  const f = await runOne(conteudoUsuario, { files: { 'src/feed.ts': `await supabase.from('comments').insert({ texto })` } });
  assert.equal(f.length, 1);
});

test('conteudo-usuario: ok quando há denúncia e bloqueio', async () => {
  const f = await runOne(conteudoUsuario, {
    files: { 'src/feed.ts': `await supabase.from('comments').insert({ texto }); export const reportComment = () => {}; export const blockUser = () => {};` },
  });
  assert.equal(f.length, 0);
});

// 9. Permissões Android
test('permissoes-android: aponta READ_SMS (alto) e READ_MEDIA_IMAGES (médio)', async () => {
  const f = await runOne(permissoesAndroid, { appJson: { android: { permissions: ['android.permission.READ_SMS', 'READ_MEDIA_IMAGES', 'CAMERA'] } } });
  const names = f.map((x) => x.title.en);
  assert.ok(names.some((n) => n.includes('READ_SMS')));
  assert.ok(names.some((n) => n.includes('READ_MEDIA_IMAGES')));
  assert.ok(!names.some((n) => n.includes('CAMERA')));
  assert.equal(f.find((x) => x.title.en.includes('READ_SMS'))!.risk, 'alto');
});

test('permissoes-android: blockedPermissions remove o alerta', async () => {
  const f = await runOne(permissoesAndroid, {
    appJson: { android: { permissions: ['READ_SMS'], blockedPermissions: ['android.permission.READ_SMS'] } },
  });
  assert.equal(f.length, 0);
});

test('permissoes-android: localização em segundo plano pelo plugin expo-location', async () => {
  const f = await runOne(permissoesAndroid, { appJson: { plugins: [['expo-location', { isAndroidBackgroundLocationEnabled: true }]] } });
  assert.equal(f.length, 1);
  assert.match(f[0].title.en, /ACCESS_BACKGROUND_LOCATION/);
});

// 10. Target SDK
test('target-sdk-android: alto com Expo SDK 52', async () => {
  const f = await runOne(targetSdkAndroid, { deps: { expo: '~52.0.0' }, appJson: {} });
  assert.equal(f[0].risk, 'alto');
});

test('target-sdk-android: ok com Expo SDK 54', async () => {
  const f = await runOne(targetSdkAndroid, { deps: { expo: '~54.0.0' }, appJson: {} });
  assert.equal(f.length, 0);
});

test('target-sdk-android: valor explícito no expo-build-properties manda', async () => {
  const f = await runOne(targetSdkAndroid, {
    deps: { expo: '~55.0.0' },
    appJson: { plugins: [['expo-build-properties', { android: { targetSdkVersion: 35 } }]] },
  });
  assert.equal(f.length, 1);
  assert.match(f[0].title.pt, /35/);
});

test('target-sdk-android: baixo quando não dá para descobrir', async () => {
  const f = await runOne(targetSdkAndroid, { appJson: {} });
  assert.equal(f[0].risk, 'baixo');
});

test('permissoes-ios: "Precisamos da localização" não diz para quê', () => {
  assert.ok(isWeakPurposeString('Precisamos da localização'));
  assert.ok(isWeakPurposeString('Este app precisa de acesso à sua câmera.'));
});
