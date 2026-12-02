/** User-facing copy (pt-BR), kept in one place. */
export const TEXT = Object.freeze({
  openInboxFirst: "Abra instagram.com/direct/inbox primeiro.",
  pausedHidden: "⏸ Pausado: volte para a aba do Instagram (com a aba escondida o Instagram não carrega a lista).",
  stopping: "Parando...",
  stopped: "Parado. ",
  finished: "Concluído. ",
  nothingSelected: "Nada marcado. Escaneie primeiro ou use “Apagar tudo direto”.",
  confirmedGroup: "grupo (confirmado nos detalhes)",
  notFound: "não encontrada na lista",
  tooManyErrors: "Vários erros seguidos (pode ser limite do Instagram).",
  listDidNotLoad: "A lista de conversas não carregou.",
  waitingForList: "Esperando a lista de conversas carregar...",
  endOfListAll: "Fim da lista. Conferindo de novo desde o topo...",
  logCopied: "Log copiado para a área de transferência.",
  logCopyFailed: "Não consegui copiar o log.",
  badgeGroup: "GRUPO",
  badgeLikelyGroup: "provável grupo",

  confirmAll:
    "Apagar TODAS as conversas individuais, de cima para baixo?\n\n" +
    "Pulados: grupos, prováveis grupos e nomes em “Nunca apagar”.\n" +
    "Se a página atualizar, continua sozinho. Só para no botão Parar.\n" +
    "Isso não pode ser desfeito.",

  confirmSelected: (count) =>
    `Apagar ${count} conversa(s)?\n` +
    "Cada uma é conferida antes: grupo não é apagado.\n" +
    "Se a página atualizar, continua sozinho. Só para no botão Parar.\n" +
    "Isso não pode ser desfeito.",

  likelyGroup: (reason) => `provável grupo (${reason})`,
  unexpectedError: (message) => `Erro inesperado (${message}).`,
  scanning: (count) => `Lendo a lista... ${count} conversas`,
  scanDone: (total, groups) =>
    `${total} conversas, ${groups} prováveis grupos (desmarcados). Revise e clique em “Apagar marcadas”.`,

  progressAll: (name, { ok, skipped, errors }) =>
    `Apagando “${name}”... (${ok} apagadas, ${skipped} puladas, ${errors} erros)`,
  progressSelected: (name, ok, remaining) => `Apagando “${name}”... (${ok} apagadas, ${remaining} restantes)`,
  endOfListSelected: (remaining) => `Fim da lista. Procurando as ${remaining} restantes desde o topo...`,
  summaryAll: ({ ok, skipped, errors }) => `${ok} apagada(s), ${skipped} pulada(s), ${errors} erro(s).`,
  summarySelected: (ok, left) =>
    `${ok} apagada(s)` + (left ? `, ${left} não encontrada(s) (em vermelho).` : "."),

  reloadCountdown: (reason, clock) =>
    `${reason} Recarregando a página em ${clock} para continuar. (Parar cancela)`,
  resumeCountdown: (seconds, ok) => `A página atualizou. Continuando em ${seconds} s... (${ok} apagadas até agora)`,
  resumeButton: (ok) => `▶ Continuar de onde parou (${ok} apagadas até agora)`,
  deleteSelectedButton: (count) => `2. Apagar marcadas (${count})`,
});
