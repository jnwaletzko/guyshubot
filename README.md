# guyshubot

The Guys' Slack bot. It started as a 2016 Hubot and is now built on [Bolt](https://docs.slack.dev/tools/bolt-js/).
It connects out to Slack over Socket Mode, so it needs no public URL or open port.

## Set up Slack

1. At <https://api.slack.com/apps>, choose **Create New App**, then **From a manifest**. Pick the workspace and paste in `manifest.json`.
2. Install the app to the workspace and copy the **Bot User OAuth Token** (`xoxb-`).
3. Under **Basic Information**, **App-Level Tokens**, generate a token with the `connections:write` scope and copy it (`xapp-`).

## Run it

```sh
cp .env.example .env   # paste in both tokens
docker compose up -d --build
docker compose logs -f # look for "guyshubot is back"
```

Then `/invite @guyshubot` in a channel and say `guyshubot help`.

Without Docker: `npm ci`, then `node --env-file=.env src/index.js` (Node 22 or later).

## Commands

Mention the bot, start with `guyshubot`, or DM it:

`pug me`, `pug bomb [N]`, `corgi me`, `corgi bomb [N]`, `beer me`, `flip`, `xkcd [random | number]`,
`map me <place>`, `directions from <a> to <b>`, `the rules`, `ping`, `time`, `echo <text>`, `help`

With an optional key in `.env`: `image me <query>`, `animate me <query>`, `youtube me <query>`

It also answers `dinner?` and `ship it` in any channel it's in.

To add a command, add an entry to `commands` in `src/commands.js`. Run the tests with `npm test`.
