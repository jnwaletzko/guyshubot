import { App } from '@slack/bolt';
import { handleMessage } from './handler.js';

for (const key of ['SLACK_BOT_TOKEN', 'SLACK_APP_TOKEN']) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

app.message(({ message, context, say, logger }) =>
  handleMessage({ message, botUserId: context.botUserId, say, logger }),
);
app.error(async (error) => app.logger.error(error));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await app.stop();
    process.exit(0);
  });
}

await app.start();
app.logger.info('guyshubot is back');
