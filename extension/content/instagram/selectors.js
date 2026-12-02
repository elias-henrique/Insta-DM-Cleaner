/**
 * Everything that depends on Instagram's markup or wording lives here,
 * so a layout change on their side means editing one file.
 */

export const ConversationRow = Object.freeze({
  SELECTOR: 'a[href*="/direct/t/"], [role="button"], [role="listitem"], [role="link"]',
  MIN_HEIGHT: 48,
  MAX_HEIGHT: 120,
  MIN_WIDTH: 180,
  /** Images smaller than this are emojis/badges, not profile pictures. */
  MIN_AVATAR_SIZE: 24,
});

export const InfoButton = Object.freeze({
  LABEL: /informa[çc][õo]es|information|detalhes|details/i,
  MAX_TOP: 170,
  MIN_LEFT_RATIO: 0.3,
});

export const THREAD_PATH = /\/direct\/t\/([^/]+)/;
export const INBOX_LINK_SELECTOR = 'a[href^="/direct/inbox"]';
export const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';
export const CLICKABLE_SELECTOR = '[role="button"], button, [role="menuitem"], a';
export const TEXT_CANDIDATE_SELECTOR = `${CLICKABLE_SELECTOR}, span, div`;

/** Patterns are matched against normalized (lowercase, single-spaced) text. */
export const Text = Object.freeze({
  MAX_LABEL_LENGTH: 40,
  GROUP_NAME: /\bgrupo\b|\bgroup\b/i,
  /** "Suelen Moreira e Simone Da Silva": automatic names of unnamed groups. */
  NAME_WITH_CONJUNCTION: /\S\s(e|and|y|&)\s+\p{Lu}/u,
  DELETE_CHAT: /^(excluir|apagar|delete|eliminar)( a)? (conversa|chat|conversation|conversación)$/,
  /** Only group details show these options. */
  GROUP_DETAILS:
    /^(sair da conversa|sair do grupo|sair do chat|leave chat|leave group|leave conversation|adicionar pessoas|add people|nome do grupo|group name|alterar nome do grupo|change group name)$/,
  CONFIRM_DELETE: /^(excluir|delete|apagar|eliminar)$/,
});
