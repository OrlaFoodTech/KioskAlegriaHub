# Gerar o APK pelo GitHub (sem conta Expo, só pelo celular)

O GitHub compila o app para você, de graça. Você não precisa de computador, Expo Go nem conta na Expo.

## Passo a passo
1. Crie uma conta em **github.com** pelo navegador do celular (se ficar difícil de usar, ative "Site para computador" no menu do navegador).
2. **New repository** → nome `kiosk-da-alegria` → marque **Private** → marque **Add a README** → **Create repository**.
3. **Add file › Upload files** → escolha o arquivo **kiosk-projeto.txt** → **Commit changes**.
4. **Add file › Create new file**. No nome, digite `.github/workflows/apk.yml` (as barras criam as pastas). Cole o conteúdo do bloco abaixo e toque em **Commit changes**.
5. Abra a aba **Actions**. O "Gerar APK" começa sozinho e leva uns 15 a 25 minutos.
6. Quando ficar verde, volte em **Code** → **Releases** → abra o mais recente e baixe o **app-release.apk**. Instale no celular permitindo "fontes desconhecidas".
   (Cópia de reserva: dentro da execução, em **Artifacts**, vem um .zip com o mesmo APK.)

Para atualizar o app depois, envie um novo `kiosk-projeto.txt` (Add file › Upload files, mesmo nome) e o build roda de novo.

## Se der erro
Abra a execução em Actions, toque no passo marcado em vermelho e me mande as últimas linhas do texto.

## Conteúdo do arquivo .github/workflows/apk.yml
```yaml
name: Gerar APK

on:
  workflow_dispatch:
  push:
    branches: [main]

permissions:
  contents: write

concurrency:
  group: apk
  cancel-in-progress: true

jobs:
  apk:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Montar projeto (quando vem em arquivo unico)
        run: |
          if [ -f kiosk-projeto.txt ]; then
          python3 - <<'PY'
          import os, re
          t = open('kiosk-projeto.txt', encoding='utf-8').read()
          p = re.split(r'^@@@ ARQUIVO: (.+) @@@\n', t, flags=re.M)
          for i in range(1, len(p), 2):
              nome, conteudo = p[i].strip(), p[i + 1]
              os.makedirs(os.path.dirname(nome) or '.', exist_ok=True)
              open(nome, 'w', encoding='utf-8').write(conteudo)
          PY
          fi

      - name: Instalar dependencias
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi

      - name: Corrigir biblioteca Bluetooth (compatibilidade com o Android novo)
        run: |
          LIB=node_modules/react-native-bluetooth-classic/android/src/main/java
          grep -rl "BuildConfig" "$LIB" | xargs sed -i -e '/^import .*\.BuildConfig;/d' -e 's/BuildConfig\.DEBUG/false/g'

      - name: Gerar projeto Android
        run: npx expo prebuild --platform android --no-install
        env:
          CI: "1"

      - name: Compilar APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleRelease --no-daemon \
            -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64 \
            -Pandroid.enableMinifyInReleaseBuilds=false 2>&1 | tee ../build.log

      - name: Mostrar erros do build
        if: failure()
        run: |
          grep -n -E "error:|e: file|What went wrong|FAILED" -A3 build.log | head -80 || true

      - uses: actions/upload-artifact@v4
        with:
          name: kiosk-da-alegria-apk
          path: android/app/build/outputs/apk/release/*.apk
          if-no-files-found: error

      - name: Publicar APK em Release
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh release create "apk-${{ github.run_number }}" android/app/build/outputs/apk/release/*.apk \
            --title "APK ${{ github.run_number }}" \
            --notes "Kiosk da Alegria - build ${{ github.run_number }}"
```
