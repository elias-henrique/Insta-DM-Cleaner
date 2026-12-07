# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

### Adicionado
- O botão flutuante pode ser arrastado para qualquer lugar da tela. Ele fica onde você soltar (preso ao canto mais
  próximo, para não sumir quando a janela muda de tamanho) e na mesma posição em todas as abas do Instagram. Um
  clique sem arrastar continua abrindo o painel.

### Alterado
- O botão flutuante começa um pouco mais acima (96 px do rodapé), sem cobrir o botão “Mensagens” do Instagram. O
  Insta DM Sender e o Insta Follow Manager começam acima dele, para os três não ficarem um em cima do outro.

## [2.0.0] — 2026-12-02

### Alterado
- Código reorganizado em módulos ES com responsabilidades separadas: `core/`, `instagram/`, `cleaner/` e `ui/`.
- Painel separado em `panel.html`, `panel.css` e `panel.js`, renderizado em Shadow DOM.
- Os dois modos de exclusão passaram a usar um único laço de execução (padrão Strategy).
- A extensão agora fica em `extension/`. Documentação e logo ficam na raiz do repositório.
- A lista "Nunca apagar" foi para o `chrome.storage`, com migração automática do local antigo.
- Novo visual do painel.

### Adicionado
- README com arquitetura, CHANGELOG, `.editorconfig`, ESLint e Prettier.

## [1.7.0]
### Corrigido
- Conversas com o mesmo nome (contas desativadas aparecem como "Usuário do Instagram") não são mais confundidas: a identificação usa nome, prévia e ID da conversa.

## [1.6.0]
### Adicionado
- O progresso é salvo a cada conversa e o trabalho continua sozinho depois que a página recarrega. Só para no botão **Parar**.
- Botão **▶ Continuar de onde parou**.

## [1.5.0]
### Adicionado
- Logo própria da extensão.

## [1.4.0]
### Corrigido
- O processo não termina mais antes da hora quando a lista demora a carregar. Ele pausa com a aba escondida e tenta de novo depois de erros.

## [1.3.0]
### Adicionado
- Modo **⚡ Apagar tudo direto**, sem precisar escanear.
### Removido
- Uso da API interna do Instagram, que passou a responder 404.

## [1.2.0]
### Alterado
- A exclusão passou a abrir a conversa e usar ⓘ → "Excluir conversa", com confirmação definitiva de grupo no painel de detalhes.

## [1.0.0]
- Primeira versão.
