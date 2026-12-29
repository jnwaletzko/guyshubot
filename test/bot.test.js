import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { handleMessage } from '../src/handler.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GIPHY_API_KEY;
});

const stub = (fn) => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const { status = 200, body = {} } = fn(String(url));
    return new Response(JSON.stringify(body), { status });
  };
  return calls;
};

async function send(text, extra = {}) {
  const sent = [];
  await handleMessage({
    message: { text, channel_type: 'channel', ...extra },
    botUserId: 'U0BOT',
    say: async (m) => sent.push(m),
    logger: { error() {} },
  });
  return sent;
}

test('answers a mention, its name, and a bare DM', async () => {
  for (const [text, extra] of [
    ['<@U0BOT> ping'],
    ['<@U0BOT>: PING'],
    ['guyshubot ping'],
    ['@guyshubot, ping'],
    ['ping', { channel_type: 'im' }],
  ]) {
    assert.equal((await send(text, extra))[0]?.text, 'PONG', text);
  }
});

test('stays quiet otherwise', async () => {
  for (const [text, extra] of [
    ['ping'],
    ['guyshubots ping'],
    ['<@U0OTHER> ping'],
    ['<@U0BOT> nonsense'],
    ['guyshubot ping', { bot_id: 'B1' }],
    ['guyshubot ping', { subtype: 'message_changed' }],
    [undefined],
  ]) {
    assert.equal((await send(text, extra)).length, 0, text);
  }
});

test('replies in the thread it was asked in', async () => {
  assert.equal((await send('guyshubot ping', { thread_ts: '1.2' }))[0].thread_ts, '1.2');
  assert.equal('thread_ts' in (await send('guyshubot ping'))[0], false);
});

test('ship it is heard anywhere, but not inside other words', async () => {
  assert.match((await send('ok lets ship it'))[0].text, /ship it/i);
  assert.equal((await send('worship italy')).length, 0);
});

test('pug bomb defaults to 5 and is capped at 10', async () => {
  const calls = stub((url) => ({
    body: { message: Array(Number(url.split('/').pop())).fill('https://x/p.jpg') },
  }));
  assert.equal((await send('guyshubot pug bomb'))[0].blocks.length, 5);
  assert.equal((await send('guyshubot pug bomb 5000'))[0].blocks.length, 10);
  assert.equal((await send('guyshubot corgi me'))[0].blocks.length, 1);
  assert.match(calls[2], /pembroke/);
});

test('xkcd by number, and a missing comic', async () => {
  stub((url) =>
    url.includes('/327/')
      ? { body: { num: 327, safe_title: 'Exploits of a Mom', img: 'https://x/m.png', alt: 'alt' } }
      : { status: 404 },
  );
  assert.equal((await send('guyshubot xkcd 327'))[0].text, '#327: Exploits of a Mom');
  assert.equal((await send('guyshubot xkcd 99999'))[0].text, "This comic doesn't exist");
});

test('dinner? falls back when the recipe has no source link', async () => {
  stub(() => ({ body: { meals: [{ idMeal: '1', strMeal: 'Mac & Cheese', strSource: '', strYoutube: null }] } }));
  assert.equal((await send('dinner?'))[0].text, 'Make some damn Mac &amp; Cheese: https://www.themealdb.com/meal/1');
});

test('echo cannot ping the channel or a person', async () => {
  const [{ text }] = await send('guyshubot echo <!channel> &lt;!here&gt; <@U0OTHER>');
  assert.equal(text.includes('<'), false);
});

test('an outage gives a friendly reply', async () => {
  stub(() => ({ status: 503 }));
  assert.match((await send('guyshubot pug me'))[0].text, /not working right now/);
});

test('image search needs a key', async () => {
  assert.match((await send('guyshubot image me cats'))[0].text, /GIPHY_API_KEY/);
  process.env.GIPHY_API_KEY = 'test';
  stub(() => ({ body: { data: [{ images: { downsized: { url: 'https://x/c.gif' } } }] } }));
  assert.equal((await send('guyshubot animate me cats'))[0].blocks[0].image_url, 'https://x/c.gif');
});

test('help lists the commands', async () => {
  assert.match((await send('guyshubot help'))[0].text, /pug bomb/);
});
