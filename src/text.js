// Slack escapes &, < and > in message text, and wraps links and mentions in <>.
const unescape = (s) => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

export const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Turns raw Slack text into what the person typed. Broadcasts become plain
// words, so "echo @channel" can't make the bot ping everyone.
export function plain(raw) {
  return unescape(
    raw
      .replace(/<!(channel|here|everyone)(\|[^>]*)?>/g, '$1')
      .replace(/<[^>|]*\|([^>]*)>/g, '$1')
      .replace(/<([^>]*)>/g, '$1'),
  ).trim();
}

// Returns the command if the message is addressed to the bot, or null.
// Works for "@guyshubot pug me", "guyshubot pug me" and any DM.
export function addressed(raw, { botUserId, name, isDm }) {
  const prefix = new RegExp(`^\\s*(?:<@${botUserId}(?:\\|[^>]*)?>|@?${name}\\b)[\\s:,]*`, 'i');
  if (prefix.test(raw)) return plain(raw.replace(prefix, ''));
  return isDm ? plain(raw) : null;
}
