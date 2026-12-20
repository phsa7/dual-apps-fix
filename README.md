# Dual Apps Fix

[English](README.en.md) · Windows · MIT · Experimental

O Android oferece dois ícones do Chrome ao abrir links? Em alguns aparelhos Xiaomi, Redmi e POCO, o Chrome também está instalado no perfil de aplicativos duplicados (XSpace). Esta ferramenta local para Windows identifica essa situação e permite remover ou reinstalar o Chrome **apenas no XSpace**.

Em um POCO X5 Pro 5G, testamos o diagnóstico, a restauração e a remoção pela interface de desenvolvimento. Depois da correção, os links testados abriram no Chrome principal. Outros aparelhos e versões da MIUI ou do HyperOS ainda precisam de validação. Projeto independente, sem vínculo com Xiaomi ou Google.

## Baixar a versão 0.1.0 Beta

Na [página da versão](https://github.com/phsa7/dual-apps-fix/releases/tag/v0.1.0), baixe `Dual-Apps-Fix-0.1.0-windows-x64.exe` e `SHA256SUMS.txt`. O executável portátil para Windows x64 requer WebView2 e ADB instalado separadamente. Não tem assinatura digital e o Windows pode exibir um aviso.

Na pasta do download, rode `Get-FileHash .\Dual-Apps-Fix-0.1.0-windows-x64.exe -Algorithm SHA256` no PowerShell. Compare o resultado com o arquivo de verificação. Se forem diferentes, não execute o arquivo.

## Antes de começar

- Confirme que o segundo Chrome tem o símbolo de aplicativo duplicado. A ferramenta não trata perfis corporativos, Segundo Espaço ou janelas extras do navegador.
- **Links em aplicativos duplicados podem parar de abrir.** Remover o navegador não força o encaminhamento ao perfil principal. Guarde os dados importantes da cópia antes de continuar. Reinstalar o pacote não garante recuperar dados ou preferências.
- Instale o [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools) oficial. Use o SDK padrão do Windows, ANDROID_HOME, ANDROID_SDK_ROOT ou adicione a pasta platform-tools ao PATH. Use apenas instalações confiáveis.
- Conecte um único aparelho por USB e feche emuladores. Em Sobre o telefone, toque sete vezes na versão da MIUI ou do SO. Em Configurações adicionais → Opções do desenvolvedor, ative Depuração USB. Autorize somente seu computador.

Abra o executável e clique em **Diagnosticar**. Se a cópia for identificada, revise o aviso antes de confirmar a correção. Para reinstalar a cópia, repita o diagnóstico e escolha **Restaurar no Dual Apps**. Desative a depuração USB ao terminar.

## Executar a partir do código

Instale Node.js 24, Rust estável e os [pré-requisitos do Tauri para Windows](https://v2.tauri.app/start/prerequisites/) incluindo as ferramentas de compilação C++ e WebView2.

```sh
npm ci
npm run tauri dev
```

Execute o diagnóstico. Confirme a remoção apenas se reconhecer o problema. Teste um link em um app comum e outro em um app duplicado. Para desfazer, execute o diagnóstico com o mesmo aparelho e escolha restaurar. Se o sistema pedir, escolha novamente o navegador padrão. Desative a depuração USB ao terminar.

## Limites e privacidade

O diagnóstico exige fabricante Xiaomi, usuário ativo 0 com Chrome habilitado e um perfil chamado XSpace com ID 999. Um ID isolado não basta. Qualquer combinação desconhecida é recusada. O aplicativo verifica novamente o transporte ADB e o estado da instalação antes de alterar o aparelho. Se ocorrer um erro, repita o diagnóstico antes de tentar de novo.

A remoção usa `pm uninstall -k --user 999 com.android.chrome`. A opção `-k` pede ao Android que preserve os dados. A restauração usa `cmd package install-existing --user 999 com.android.chrome`. A ferramenta não altera manualmente o navegador padrão. O Android pode atualizar as preferências por conta própria.

O app não envia telemetria. ADB lê identificadores, perfis e pacotes localmente. Nunca publique saídas brutas do ADB, números de série, nomes de perfis pessoais ou capturas com dados privados.

## Desenvolvimento

`npm run build` verifica os tipos e compila a interface. `npm test` executa os testes Rust sem celular. Para gerar um executável local, rode `npm run tauri build -- --no-bundle`. Não distribua builds de depuração.

Contribuições são bem-vindas. Inclua testes com dados fictícios, preserve as verificações de perfil e descreva como reproduzir o problema. [Licença MIT](LICENSE).
