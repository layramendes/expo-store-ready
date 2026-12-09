# Checklist aberto: app Expo pronto para a loja

Versão 0.1 · 09/12/2026 · Apple App Store e Google Play
Os itens marcados com 🤖 a ferramenta `expo-store-ready` confere sozinha. Os outros são para conferir à mão.

## Antes de tudo

- [ ] 🤖 Target SDK do Android é 36 ou mais (Expo SDK 54 ou mais novo). [Google: target API](https://developer.android.com/google/play/requirements/target-sdk)
- [ ] 🤖 Nenhum texto de teste na tela: lorem ipsum, texto do modelo do Expo, e-mail de teste, "em breve", TODO. [Apple 2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness)
- [ ] 🤖 Nenhum endereço de desenvolvimento (`localhost`, `192.168…`) no código.
- [ ] Nome do app, ícone e tela de abertura são os definitivos (não "my-app").
- [ ] O app abre e funciona num aparelho real, sem travar, nas duas plataformas. [Apple 2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness)

## Conta e login

- [ ] 🤖 Se o app cria conta, existe "Excluir minha conta" dentro do app. [Apple 5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage) · [Google](https://support.google.com/googleplay/android-developer/answer/13327111)
- [ ] Existe também uma página na web para pedir a exclusão, cadastrada no Play Console. [Google](https://support.google.com/googleplay/android-developer/answer/13327111)
- [ ] 🤖 Se tem login com Google, Facebook ou outro, existe "Entrar com a Apple" (ou outra opção que cumpra a regra 4.8) no iOS. [Apple 4.8](https://developer.apple.com/app-store/review/guidelines/#login-services)
- [ ] Se o app tem login, as notas para o revisor trazem uma conta de demonstração que funciona, com o servidor ligado (modo demo no lugar da conta só com aprovação prévia da Apple). [Apple 2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness)

## Privacidade

- [ ] 🤖 Cada permissão do iOS tem um texto que diz para que o dado é usado. Ex.: "Usamos a câmera para você fotografar o boleto e anexar à conta." [Apple 5.1.1(ii)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage)
- [ ] 🤖 Link da política de privacidade dentro do app, em lugar fácil, e funcionando. [Apple 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage) · [Google: Dados do Usuário](https://support.google.com/googleplay/android-developer/answer/10144311)
- [ ] O mesmo link está no App Store Connect e no Play Console.
- [ ] A política diz que dados coleta, para quê, com quem compartilha, por quanto tempo guarda e como pedir a exclusão. [Apple 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage)
- [ ] 🤖 Manifesto de privacidade da Apple declara as APIs com motivo obrigatório usadas pelo app e pelas bibliotecas. [Apple](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api)
- [ ] Rótulos de privacidade (App Store Connect) e formulário de Segurança dos Dados (Play Console) batem com o que o app e as bibliotecas coletam de verdade.
- [ ] Se o app rastreia a pessoa para anúncios entre apps de outras empresas, pede permissão pelo App Tracking Transparency. [Apple 5.1.2](https://developer.apple.com/app-store/review/guidelines/#data-use-and-sharing)

## Permissões do Android

- [ ] 🤖 Nenhuma permissão restrita sem necessidade: SMS, registro de chamadas, todos os arquivos, lista de apps instalados, instalar apps, localização em segundo plano, acessibilidade. [Google](https://support.google.com/googleplay/android-developer/answer/9888170)
- [ ] 🤖 Fotos e vídeos: usa o seletor do sistema, a menos que acessar a galeria seja a função central. [Google](https://support.google.com/googleplay/android-developer/answer/14115180)
- [ ] Rodou `npx expo prebuild --platform android` e conferiu o `AndroidManifest.xml` gerado (bibliotecas acrescentam permissões).
- [ ] Permissões que ficaram têm a declaração preenchida no Play Console.

## Pagamentos

- [ ] 🤖 Assinatura, recurso premium ou conteúdo digital é vendido pela compra da loja. [Apple 3.1.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase) · [Google: Pagamentos](https://support.google.com/googleplay/android-developer/answer/9858738)
- [ ] 🤖 Existe "Restaurar compras" na tela de planos. [Apple 3.1.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase)
- [ ] Link para pagar fora da loja aparece no iOS só na vitrine dos EUA, se aparecer. [Apple 3.1.1(a)](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase)
- [ ] Se vende produto físico ou serviço presencial, isso está explicado nas notas para o revisor.

## Conteúdo de usuários

- [ ] 🤖 Se usuários publicam posts, comentários ou mensagens: existe denúncia, bloqueio de usuário e moderação. [Apple 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content) · [Google: UGC](https://support.google.com/googleplay/android-developer/answer/9876937)
- [ ] A pessoa aceita os termos de uso antes de publicar. [Google: UGC](https://support.google.com/googleplay/android-developer/answer/9876937)
- [ ] Existe um contato publicado (e-mail ou página de suporte). [Apple 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content)

## Na hora de enviar

- [ ] URL de suporte funcionando, com um jeito fácil de falar com você. [Apple 1.5](https://developer.apple.com/app-store/review/guidelines/#developer-information)
- [ ] Capturas de tela mostram o app de verdade, sem telas que não existem.
- [ ] Notas para o revisor explicam o que não é óbvio: login de demonstração, recursos que dependem de lugar ou hardware, como funciona a moderação.
- [ ] Rodou `npx expo-store-ready` e resolveu todos os riscos altos.

---

Este checklist é aberto (MIT). Sugestões e correções são bem-vindas. Não substitui as regras oficiais, que mudam: confira sempre os links.
