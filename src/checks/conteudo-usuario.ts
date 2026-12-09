import { anySource, grep, hasDep } from '../project.js';
import { RULES } from '../rules.js';
import type { Check } from '../types.js';

const UGC_LIBS = ['react-native-gifted-chat', 'stream-chat-expo', 'stream-chat-react-native', '@sendbird/uikit-react-native', '@cometchat/chat-sdk-react-native'];
const UGC_CODE =
  /\.from\(\s*["'`](posts|comments|comentarios|messages|mensagens|reviews|avaliacoes|chat_messages|feed)["'`]\s*\)\s*\.(insert|upsert)|\b(addComment|createPost|postComment|sendMessage|publishPost)\s*\(|collection\(\s*[^,]*,?\s*["'`](posts|comments|messages)["'`]\s*\)/i;
const MODERATION =
  /report(Post|Comment|User|Content|Abuse|Message)|denunci|block(User|edUsers|ed_users)\b|bloquear|silenciar usu|flag(Content|Post|Comment)|moderat/i;

export const conteudoUsuario: Check = {
  id: 'conteudo-usuario',
  title: { pt: 'Conteúdo de usuários sem denúncia e bloqueio', en: 'User content without report and block' },
  store: 'ambas',
  rules: [RULES.apple_1_2, RULES.google_ugc],
  run(ctx) {
    const dep = hasDep(ctx, ...UGC_LIBS);
    const hits = grep(ctx, UGC_CODE, 5).map((h) => h.where);
    const where = [...(dep ? [`package.json (${dep})`] : []), ...hits];
    if (where.length === 0 || anySource(ctx, MODERATION)) return [];
    return [
      {
        checkId: this.id,
        risk: 'alto',
        store: 'ambas',
        title: { pt: 'Usuários publicam conteúdo, mas não dá para denunciar nem bloquear', en: 'Users post content, but cannot report or block' },
        detail: {
          pt: 'Achei publicação de posts, comentários ou mensagens entre usuários, mas nenhum fluxo de denúncia, bloqueio ou moderação. A Apple pede filtro, denúncia com resposta rápida, bloqueio e contato publicado; o Google pede moderação, denúncia, bloqueio e aceite dos termos antes de publicar.',
          en: 'Found users posting content, comments or messages, but no report, block or moderation flow. Apple requires filtering, reporting with timely response, blocking and published contact info; Google requires moderation, reporting, blocking and accepting terms before posting.',
        },
        fix: {
          pt: 'Adicione "Denunciar" em cada post/mensagem, "Bloquear usuário" no perfil, aceite dos termos antes de publicar, um filtro de palavras e um e-mail de contato visível. Diga nas notas para o revisor como a moderação funciona.',
          en: 'Add "Report" on each post/message, "Block user" on profiles, terms acceptance before posting, a word filter and a visible contact email. Explain moderation in the review notes.',
        },
        rules: [RULES.apple_1_2, RULES.google_ugc],
        where,
      },
    ];
  },
};
