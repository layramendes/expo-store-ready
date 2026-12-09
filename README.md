# expo-store-ready

> Ferramenta aberta (MIT) que acha, no código de um app **Expo / React Native**, os motivos de recusa mais comuns da **App Store** e do **Google Play**, antes do envio.
>
> *Open-source (MIT) CLI that finds the most common **App Store** and **Google Play** rejection reasons in an **Expo / React Native** project, before you submit.*

```bash
npx expo-store-ready            # na pasta do app / inside your app folder
npx expo-store-ready ./meu-app --lang en
```

Ainda não publicado no npm. Para rodar a partir desta pasta / *Not on npm yet. To run from this folder:*

```bash
npm install
npm run build
node dist/src/cli.js caminho/do/app
```

## As 10 checagens / The 10 checks

Cada checagem cita a regra oficial. Nada aqui é regra inventada: os textos foram conferidos nas páginas da Apple e do Google em 09/12/2026.
*Each check cites the official rule, checked against Apple's and Google's pages on 9 Dec 2026.*

| # | id | O que procura / What it looks for | Loja | Regra / Rule |
|---|----|-----------------------------------|------|--------------|
| 1 | `permissoes-ios` | Biblioteca que pede câmera, fotos, localização, contatos, microfone, Face ID ou rastreamento sem texto de permissão, ou com texto genérico/de teste (inclui o padrão do Expo "Allow $(PRODUCT_NAME)…") | Apple | [5.1.1(ii)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage) |
| 2 | `manifesto-privacidade` | Bibliotecas que usam APIs com motivo obrigatório sem declaração em `ios.privacyManifests` | Apple | [Required reason APIs / ITMS-91053](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api) |
| 3 | `exclusao-conta` | App cria conta mas não tem fluxo de excluir conta | Apple + Google | [5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage), [Play: account deletion](https://support.google.com/googleplay/android-developer/answer/13327111) |
| 4 | `login-apple` | Login com Google/Facebook/etc. sem opção equivalente ("Entrar com a Apple") | Apple | [4.8](https://developer.apple.com/app-store/review/guidelines/#login-services) |
| 5 | `politica-privacidade` | Sem link de política de privacidade no app, link de exemplo/local, ou link que não abre | Apple + Google | [5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage), [2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness), [Play: User Data](https://support.google.com/googleplay/android-developer/answer/10144311) |
| 6 | `textos-teste` | Lorem ipsum, texto do modelo do Expo, e-mail de teste, `localhost`, TODO na tela, "em breve", nome padrão do app | Apple | [2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness) |
| 7 | `compras-digitais` | Pagamento externo (Stripe, Mercado Pago, Asaas, Hotmart, Kiwify, Pagar.me) sem compra pela loja; compra pela loja sem "Restaurar compras" | Apple + Google | [3.1.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase), [Play: Payments](https://support.google.com/googleplay/android-developer/answer/9858738) |
| 8 | `conteudo-usuario` | Usuários publicam posts/comentários/mensagens sem denúncia, bloqueio ou moderação | Apple + Google | [1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content), [Play: UGC](https://support.google.com/googleplay/android-developer/answer/9876937) |
| 9 | `permissoes-android` | Permissões restritas: SMS, registro de chamadas, todos os arquivos, lista de apps, instalar apps, localização em segundo plano, acessibilidade, fotos/vídeos, alarme exato, serviço em primeiro plano | Google | [Play: sensitive permissions](https://support.google.com/googleplay/android-developer/answer/9888170), [Play: photo & video](https://support.google.com/googleplay/android-developer/answer/14115180) |
| 10 | `target-sdk-android` | Target SDK abaixo de 36 (exigido desde 31/08/2026), pelo `expo-build-properties`, `build.gradle` ou versão do Expo SDK (54+ já mira 36) | Google | [Play: target API](https://developer.android.com/google/play/requirements/target-sdk) |

## Opções / Options

| Opção | O que faz |
|-------|-----------|
| `--lang pt\|en` | Idioma da saída (padrão `pt`) / output language |
| `--json` | Saída em JSON, para CI ou outras ferramentas |
| `--offline` | Não testa os links na internet |
| `--config arquivo.json` | Usa a config resolvida (`npx expo config --json > expo-config.json`), para quem usa `app.config.js` |
| `--only id1,id2` | Roda só algumas checagens |
| `--fail-on alto\|medio\|baixo\|nunca` | Sai com código 1 a partir desse risco (padrão `alto`), para barrar o build no CI |
| `--list` | Lista as 10 checagens |

## Exemplo real / Real example

`examples/app-com-problemas` tem 13 problemas plantados de propósito. Saída real (resumo; completa em `examples/saidas/`):

```
Pré-revisão de loja · my-app
Resultado: 10 risco(s) alto(s), 3 médio(s), 0 baixo(s) · 0 de 10 checagens sem problema

ALTO · Apple · Sem texto de permissão para câmera
ALTO · Apple · Texto de permissão fraco para localização
MÉDIO · Apple · Manifesto de privacidade incompleto
ALTO · Apple e Google Play · O app cria conta, mas não deixa excluir
ALTO · Apple · Login com Google/Facebook sem "Entrar com a Apple"
ALTO · Apple e Google Play · Link de política de privacidade não abre
MÉDIO · Apple · 4 texto(s) de teste ou provisório(s)
ALTO · Apple e Google Play · Pagamento externo sem compra pela loja
ALTO · Apple e Google Play · Usuários publicam conteúdo, mas não dá para denunciar nem bloquear
ALTO · Google Play · Permissão sensível: READ_SMS
ALTO · Google Play · Permissão sensível: ACCESS_BACKGROUND_LOCATION
MÉDIO · Google Play · Permissão sensível: READ_MEDIA_IMAGES
ALTO · Google Play · Expo SDK 52 mira um Android antigo
```

Cada item traz **o quê**, **como corrigir**, **onde** (arquivo:linha) e **a regra** com link. `examples/app-arrumado` passa nas 10.

## Como funciona / How it works

- Lê `package.json`, `app.json` (ou a config resolvida), o código em `.ts/.tsx/.js/.jsx` (fora `node_modules`, `ios`, `android`, testes) e, se existir, `android/app/src/main/AndroidManifest.xml` e `build.gradle`.
- **Não executa** `app.config.js` por segurança; use `--config`.
- Sem dependências em tempo de execução. Só testa links se você não usar `--offline`.

## Limites conhecidos / Known limits

- É análise estática por padrões: pode dar falso positivo (ex.: link de pagamento para produto físico) e falso negativo (ex.: exclusão de conta feita só no site). Sempre leia o motivo antes de mudar o código.
- Não lê o que só aparece no build final (permissões que bibliotecas acrescentam). Para Android, rode `npx expo prebuild` e o manifesto gerado entra na checagem 9.
- A lista de bibliotecas do manifesto de privacidade é curta de propósito. Antes de enviar, gere o relatório de privacidade no Xcode.
- Não substitui a revisão da Apple nem do Google, e não garante aprovação.

## Testes

```bash
npm test   # 33 testes / 33 tests
```

## Licença

MIT.
