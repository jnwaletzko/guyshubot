import { commands, listeners } from './commands.js';
import { addressed, plain } from './text.js';

const find = (list, text) => {
  for (const c of list) {
    const match = text.match(c.re);
    if (match) return () => c.run(match);
  }
};

// Edits, deletes, joins and bot posts carry another subtype or a bot_id.
const ALLOWED_SUBTYPES = [undefined, 'file_share', 'thread_broadcast'];

export async function handleMessage({ message, botUserId, name = 'guyshubot', say, logger }) {
  if (!ALLOWED_SUBTYPES.includes(message.subtype) || message.bot_id || !message.text) return;

  const command = addressed(message.text, { botUserId, name, isDm: message.channel_type === 'im' });
  const run = (command !== null && find(commands, command)) || find(listeners, plain(message.text));
  if (!run) return;

  let reply;
  try {
    reply = await run();
  } catch (err) {
    logger.error(err);
    reply = "Sorry, that one's not working right now.";
  }
  await say({
    ...(typeof reply === 'string' ? { text: reply } : reply),
    ...(message.thread_ts && { thread_ts: message.thread_ts }),
  });
}
