<div align="center">
  <img src="assets/brand/logo.png" alt="Insta DM Cleaner" width="120" />

  <h1>Insta DM Cleaner</h1>

  <p>Extensão para Chrome e Brave que apaga em massa as conversas individuais da DM do Instagram, sem tocar nos grupos.</p>

  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white" />
    <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES2022%20modules-F7DF1E?logo=javascript&logoColor=black" />
    <img alt="Sem dependências" src="https://img.shields.io/badge/runtime-zero%20depend%C3%AAncias-2ea44f" />
  </p>
</div>

---

## Funcionalidades

- **Apagar tudo direto**: percorre a caixa de entrada de cima para baixo e apaga cada conversa individual.
- **Escanear → revisar → apagar**: lista todas as conversas para você escolher o que apagar.
- **Grupos nunca são apagados**: um palpite rápido na lista (duas fotos, "grupo" no nome, "Fulano e Ciclano") e uma **confirmação definitiva** no painel ⓘ da conversa ("Sair da conversa" e "Adicionar pessoas" só existem em grupos).
- **Lista "Nunca apagar"**: protege nomes específicos.
- **Sobrevive a atualizações da página**: o progresso é salvo a cada conversa e o trabalho continua sozinho depois de um F5. Só para no botão **Parar**.
- **Contas desativadas** ("Usuário do Instagram"): cada conversa é identificada por nome, prévia e ID da conversa, então nomes repetidos não se confundem.
- **Resiliente**: espera a lista carregar, pausa com a aba escondida, tenta de novo quando dá erro e, se houver erros seguidos, espera cada vez mais (1 → 30 min) antes de recarregar.

## Instalação

1. Abra `chrome://extensions` (ou `brave://extensions`) e ative o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e escolha a pasta **`extension/`**.
3. No Brave: clique com o botão direito no ícone, vá em **Pode ler e alterar os dados do site** e escolha **Em www.instagram.com**.

## Como usar

1. Abra <https://www.instagram.com/direct/inbox/> com a janela maximizada.
2. Clique no botão flutuante (canto inferior direito) ou no ícone da extensão. Arraste o botão flutuante para qualquer lugar da tela: ele fica onde você soltar, em todas as abas.
3. Escolha **⚡ Apagar tudo direto** ou **1. Escanear** → revise → **2. Apagar marcadas**.

> "Excluir conversa" apaga a conversa **só para você**: a outra pessoa continua com as mensagens.
> Use um intervalo de 3 s ou mais para não acionar os limites do Instagram.

## Como funciona

```mermaid
flowchart LR
    A[Próxima conversa da lista] --> B{Parece grupo<br/>ou está protegida?}
    B -- sim --> A
    B -- não --> C[Abre a conversa]
    C --> D[Abre os detalhes ⓘ]
    D --> E{É grupo?}
    E -- sim --> F[Marca como GRUPO<br/>e volta para a caixa de entrada] --> A
    E -- não --> G[Excluir conversa → confirmar]
    G --> H[Salva o progresso] --> A
```

## Arquitetura

```
extension/                     ← pasta carregada no navegador
├── manifest.json
├── background/
│   └── service-worker.js      ícone da barra, timers que não sofrem throttling, id da aba
├── shared/
│   └── messages.js            contrato de mensagens worker ⇄ content script
├── content/
│   ├── loader.js              content script clássico que carrega os módulos (import dinâmico)
│   ├── main.js                composição: monta o painel e liga as ações
│   ├── core/                  infraestrutura sem regra de negócio
│   │   ├── config.js          chaves, limites e tempos
│   │   ├── runtime.js         mensagens e sleep pelo service worker
│   │   ├── storage.js         progresso e lista "Nunca apagar" (chrome.storage)
│   │   ├── logger.js          log que sobrevive ao F5
│   │   └── utils.js
│   ├── instagram/             tudo que depende do HTML do Instagram
│   │   ├── selectors.js       seletores e textos reconhecidos, em um só lugar
│   │   ├── dom.js             cliques simulados e busca por texto
│   │   ├── inbox.js           leitura e rolagem da lista de conversas
│   │   └── thread.js          abrir conversa → ⓘ → excluir
│   ├── cleaner/               regra de negócio
│   │   ├── cleaner.js         orquestra escaneamento, execução, recarga e retomada
│   │   ├── strategies.js      "apagar tudo" e "apagar marcadas" (padrão Strategy)
│   │   ├── run-state.js       progresso serializável da execução
│   │   ├── run-control.js     sinal de parada e pausa com aba escondida
│   │   └── conversations.js   modelo da lista exibida no painel
│   └── ui/
│       ├── panel.html         marcação do painel
│       ├── panel.css          estilos (tokens de design, BEM)
│       ├── panel.js           renderização e eventos (sem regra de negócio)
│       ├── launcher-drag.js   botão flutuante arrastável, com a posição salva
│       └── texts.js           todos os textos da interface
└── icons/
assets/brand/logo.png          logo original (fonte dos ícones)
```

### Decisões técnicas

| Decisão | Por quê |
| --- | --- |
| **Shadow DOM** no painel | O CSS do Instagram não afeta o painel, e o nosso não afeta o Instagram. |
| **ES modules via `import()` dinâmico** | Content scripts do MV3 não podem ser módulos. Um `loader.js` mínimo carrega o app modular. |
| **HTML, CSS e JS separados** | `panel.html` e `panel.css` são carregados em tempo de execução. O JS só renderiza e reage a eventos. |
| **Camada `instagram/` isolada** | Se o Instagram mudar o layout, a correção fica em `selectors.js`, `inbox.js` e `thread.js`. |
| **Strategy para os modos** | Um único laço de execução (`Cleaner#execute`) e duas estratégias que só decidem qual é o próximo alvo. |
| **`sleep` pelo service worker** | O navegador desacelera os timers de abas em segundo plano; os do worker continuam normais. |
| **Progresso em `chrome.storage`** | O trabalho continua sozinho depois de qualquer recarga, só na aba que o começou. |
| **Zero dependências em runtime** | Nada de build: o que está em `extension/` é exatamente o que roda. |

## Desenvolvimento

A extensão não tem etapa de build: edite os arquivos em `extension/` e clique em **Recarregar** em `chrome://extensions`.

```bash
# lint e formatação (precisa de Node.js)
npm install
npm run lint
npm run format
```

## Autor

Feito por **Elias Henrique**.

<a href="https://www.linkedin.com/in/elias-henrique-silva-a1597a443/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-Elias%20Henrique-0A66C2?logo=linkedin&logoColor=white" /></a>

### Apoie o projeto

Se a extensão te ajudou, me manda um Pix 😄

```text
0df18c80-055f-4488-8b9b-8f1326c68240
```

## Aviso

Projeto pessoal, sem vínculo com o Instagram ou a Meta. Ele automatiza cliques na interface web, então uma mudança no layout do Instagram pode quebrá-lo. Use por sua conta e risco.
