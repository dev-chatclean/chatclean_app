# ChatClean App

Aplicativo móvel (iOS e Android) do ChatClean, o CRM omnichannel da ChatClean. O atendente usa o app para responder às conversas, acompanhar notificações e trabalhar fora do computador, conectado ao servidor `chat.chatclean.com.br`.

<p>
  <img src="docs/screenshots/login-android.png" width="240" alt="Login do ChatClean no Android" />
  <img src="docs/screenshots/login-ios.png" width="240" alt="Login do ChatClean no iOS" />
</p>

Este repositório é um fork do [Chatwoot Mobile App](https://github.com/chatwoot/chatwoot-mobile-app), mantido em `dev-chatclean/chatclean_app`. As histórias ficam no Jira, no épico CCV2-67.

## Stack

- React Native 0.86, Expo SDK 57 e TypeScript
- React Navigation, Redux Toolkit + redux-persist
- twrnc (Tailwind) com as paletas Radix; o verde da marca entra no lugar da escala `blue`
- axios, ActionCable (tempo real), FlashList, Reanimated
- Firebase Messaging + Notifee (push), Sentry (erros), i18n-js (traduções)
- Jest + Testing Library

## Pré-requisitos

| Ferramenta | Versão | Observação |
| --- | --- | --- |
| Node | 22 | |
| pnpm | 10.11 | `corepack enable` já usa a versão do `package.json` |
| JDK | 17 | no Mac: `brew install openjdk@17` |
| Android SDK | API 36 | Android Studio ou `brew install --cask android-commandlinetools` |
| Xcode | 27 ou mais novo | só no Mac, para o iOS |
| CocoaPods | 1.17 | `brew install cocoapods` |
| EAS CLI | mais recente | `npx eas-cli@latest`, login com a conta Expo da ChatClean |

No Mac, deixe no shell:

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools   # ou ~/Library/Android/sdk com o Android Studio
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
```

## Primeira vez

```sh
pnpm install
cp .env.example .env
cp firebase-placeholders/google-services.json .
cp firebase-placeholders/GoogleService-Info.plist .
```

No `.env`, preencha pelo menos:

```sh
EXPO_PUBLIC_CHATWOOT_BASE_URL=https://chat.chatclean.com.br
EXPO_PUBLIC_ANDROID_GOOGLE_SERVICES_FILE=./google-services.json
EXPO_PUBLIC_IOS_GOOGLE_SERVICES_FILE=./GoogleService-Info.plist
EXPO_PUBLIC_ALLOW_SERVER_CHANGE=true   # mostra "Change URL" no login, útil em desenvolvimento
SENTRY_DISABLE_AUTO_UPLOAD=true        # sem isso o build local tenta enviar os símbolos ao Sentry e falha
```

Os arquivos de `firebase-placeholders/` são falsos: servem só para o app compilar e abrir. O push de verdade depende do projeto Firebase da ChatClean (CCV2-70). Os arquivos reais nunca vão para o repositório. O `.env`, o `google-services.json` e o `GoogleService-Info.plist` da raiz estão no `.gitignore`.

Depois, gere as pastas nativas:

```sh
npx expo prebuild --clean
```

Use sempre `--clean`. Um prebuild que falhou no meio deixa `android/` ou `ios/` incompletos, e o build seguinte quebra com erros como `app.notifee:core not found`.

## Rodar no Android (emulador)

1. Crie o emulador uma vez, por exemplo um Pixel 7 com `system-images;android-36;google_apis;arm64-v8a`, e ligue-o.
2. Rode `npx expo run:android`. Ele compila, instala e sobe o Metro.

Se o app abrir com a tela preta, é porque abriu antes de o Metro ficar pronto. Com o Metro de pé, rode:

```sh
adb reverse tcp:8081 tcp:8081
adb shell am start -a android.intent.action.VIEW \
  -d "chatwootapp://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081"
```

## Rodar no iOS (simulador)

No Xcode 27, o `npx expo run:ios` confunde o simulador com um aparelho físico e pede assinatura de código. Compile direto com o `xcodebuild`:

```sh
cd ios && pod install && cd ..
xcrun simctl list devices available            # pegue o UDID de um iPhone
xcrun simctl boot <UDID>

SENTRY_DISABLE_AUTO_UPLOAD=true xcodebuild \
  -workspace ios/ChatClean.xcworkspace -scheme ChatClean \
  -configuration Debug -sdk iphonesimulator \
  -destination 'id=<UDID>' -derivedDataPath ios/build \
  CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE=NO build

xcrun simctl install <UDID> ios/build/Build/Products/Debug-iphonesimulator/ChatClean.app
npx expo start --dev-client
xcrun simctl launch <UDID> br.com.chatclean.app
```

- **Onde ver o simulador:** o Xcode 27 não tem mais o app Simulator. A tela do iPhone aparece no DeviceHub (`/Applications/Xcode.app/Contents/Applications/DeviceHub.app`).
- **Se o `simctl` travar:** rode `killall -9 com.apple.CoreSimulator.CoreSimulatorService` e ligue o simulador de novo.
- **Espaço em disco:** o build do iOS ocupa muitos GB. Se aparecer `No space left on device`, apague `ios/build` e `android/app/build`, que são recriados no próximo build.

## Metro e dados salvos

- Depois de mudar o `.env` ou o `app.config.ts`, pare o Metro e suba de novo com `npx expo start --dev-client --clear`. Um Metro antigo continua servindo o código velho.
- O app guarda o servidor e a sessão no armazenamento local. Se ele abrir com um servidor errado depois de uma mudança, limpe os dados:
  - Android: `adb shell pm clear br.com.chatclean.app`
  - iOS: desinstale com `xcrun simctl uninstall <UDID> br.com.chatclean.app`

## Testes e lint

```sh
pnpm lint            # ESLint + Prettier
npx tsc --noEmit     # tipos
pnpm test            # Jest
```

Os três rodam no CI (`.github/workflows/ci.yml`) em todo pull request e precisam passar antes do merge.

## Idioma e vocabulário

- O app segue o idioma do aparelho até o usuário escolher outro em Configurações: aparelho em português abre em pt-BR, qualquer outro idioma abre em inglês.
- A tradução oficial (`src/i18n/pt_BR.json`, vinda do Crowdin do Chatwoot) não é editada. O que falta nela e o vocabulário da ChatClean ficam em `src/i18n/chatclean/pt_BR.json`, aplicado por cima na carga. Os textos novos da ChatClean, como os de tempo relativo, ficam em `src/i18n/chatclean/en.json`.
- O vocabulário segue o sistema web em produção: "Canal" no lugar de "Caixa de entrada" e "Notificações" para a tela de notificações.
- Depois de trazer uma versão nova do Chatwoot, rode `pnpm test`. O teste `src/i18n/specs/chatcleanPtBR.spec.ts` lista os textos novos ainda sem tradução e qualquer "caixa de entrada" que tenha voltado. Corrija em `src/i18n/chatclean/pt_BR.json`.

## Builds com o EAS

O app está ligado ao projeto Expo `@chatcleancode/chatclean-app`. Os perfis ficam em `eas.json`:

| Perfil | Para quê |
| --- | --- |
| `development` | dev client instalável em aparelho, com "Change URL" |
| `development-simulator` | o mesmo, para o simulador do iOS |
| `preview` | build interno para testar antes das lojas, com "Change URL" |
| `production` | lojas; servidor fixo em `chat.chatclean.com.br` e versão incrementada pelo EAS |

```sh
npx eas-cli@latest build -p android --profile preview
npx eas-cli@latest build -p ios --profile development-simulator
```

As chaves (Apple, Google, Sentry, Firebase) ficam nos secrets do EAS e do GitHub, nunca no repositório.

## Como contribuir

- **Branches:** saem de `develop` e levam a chave do Jira, por exemplo `feature/CCV2-70-push`.
- **Commits:** no padrão Conventional Commits com a chave, por exemplo `feat(push): CCV2-70 register device token`.
- **Pull requests:** vão para `develop` e precisam do CI verde. Se mudam telas, levam prints do iOS e do Android; a checagem `UI evidence` cobra isso.
- **Atualizações do Chatwoot:** os textos de marca são trocados na carga, em `src/i18n/brandTranslations.js`, e os arquivos de tradução continuam iguais aos do upstream. Assim as atualizações do Chatwoot entram com menos conflito.

## Licença

MIT. O código de origem é do Chatwoot Inc.; veja [LICENSE](LICENSE).
