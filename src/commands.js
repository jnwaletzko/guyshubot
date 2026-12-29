import { escape } from './text.js';

const MAX_BOMB = 10;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

async function getJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'guyshubot', Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`${new URL(url).host} returned ${res.status}`), { status: res.status });
  }
  return res.json();
}

const images = (text, urls) => ({
  text,
  blocks: urls.map((url) => ({ type: 'image', image_url: url, alt_text: text })),
});

async function dogs(breed, label, count = 1) {
  const n = Math.min(Math.max(Number(count), 1), MAX_BOMB);
  const { message } = await getJson(`https://dog.ceo/api/breed/${breed}/images/random/${n}`);
  return images(label, message);
}

async function getComic(which) {
  if (/^\d+$/.test(which)) return getJson(`https://xkcd.com/${Number(which)}/info.0.json`);
  const latest = await getJson('https://xkcd.com/info.0.json');
  if (which !== 'random') return latest;
  let num;
  do num = 1 + Math.floor(Math.random() * latest.num);
  while (num === 404); // xkcd skipped 404 on purpose
  return getJson(`https://xkcd.com/${num}/info.0.json`);
}

async function xkcd(which) {
  let comic;
  try {
    comic = await getComic(which);
  } catch (err) {
    if (err.status === 404) return "This comic doesn't exist";
    throw err;
  }
  const title = `#${comic.num}: ${comic.safe_title}`;
  const alt = (comic.alt || title).slice(0, 2000);
  return {
    text: escape(title),
    blocks: [
      { type: 'image', image_url: comic.img, alt_text: alt, title: { type: 'plain_text', text: title } },
      { type: 'context', elements: [{ type: 'plain_text', text: alt }] },
    ],
  };
}

async function giphy(query) {
  const key = process.env.GIPHY_API_KEY;
  if (!key) return 'Image search is off. Set GIPHY_API_KEY to turn it on.';
  const params = new URLSearchParams({ api_key: key, q: query.slice(0, 50), limit: '15', rating: 'pg-13' });
  const { data } = await getJson(`https://api.giphy.com/v1/gifs/search?${params}`);
  if (!data.length) return `No images for "${escape(query)}"`;
  return images(`${query.slice(0, 200)} (via GIPHY)`, [pick(data).images.downsized.url]);
}

async function youtube(query) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return 'YouTube search is off. Set YOUTUBE_API_KEY to turn it on.';
  const params = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '15', q: query, key });
  const { items } = await getJson(`https://www.googleapis.com/youtube/v3/search?${params}`);
  if (!items?.length) return `No video results for "${escape(query)}"`;
  return `https://www.youtube.com/watch?v=${pick(items).id.videoId}`;
}

async function dinner() {
  const { meals } = await getJson('https://www.themealdb.com/api/json/v1/1/random.php');
  const meal = meals[0];
  const link = meal.strSource || meal.strYoutube || `https://www.themealdb.com/meal/${meal.idMeal}`;
  return `Make some damn ${escape(meal.strMeal)}: ${escape(link)}`;
}

const FLIPS = [
  '(╯°□°）╯︵ ┻━┻',
  '┬─┬ ノ( ゜-゜ノ)',
  '(ノ ゜Д゜)ノ ︵ ┻━┻',
  '(╯°□°)╯︵ ┻━┻ ︵ ╯(°□° ╯)',
  '(ノ^_^)ノ┻━┻ ┬─┬ ノ( ^_^ノ)',
  '(._.) ~ ︵ ┻━┻',
  'ʕノ•ᴥ•ʔノ ︵ ┻━┻',
  '(/¯◡ ‿ ◡)/¯ ~ ┻━┻',
  '┻━┻ ︵ ლ(⌒-⌒ლ)',
];

const BEERS = [
  '🍺 One cold one, coming up.',
  '🍻 Cheers!',
  '🍺🍺 Two, because you look like you need it.',
  "🍺 It's five o'clock somewhere.",
  "🚱 Bar's closed. Kidding. 🍺",
];

const SQUIRRELS = ['🐿️🚢 Ship it!', '🐿️ The squirrel approves. Ship it.', '🚢🚢🚢 SHIP IT 🐿️'];

const RULES = [
  '0. A robot may not harm humanity, or, by inaction, allow humanity to come to harm.',
  '1. A robot may not injure a human being or, through inaction, allow a human being to come to harm.',
  '2. A robot must obey any orders given to it by human beings, except where such orders would conflict with the First Law.',
  '3. A robot must protect its own existence as long as such protection does not conflict with the First or Second Law.',
].join('\n');

const mapUrl = (place) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
const directionsUrl = (from, to) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;

// Answered only when someone talks to the bot. First match wins.
export const commands = [
  { help: 'help', re: /^help$/i, run: () => helpText() },
  { help: 'pug me', re: /^pug me$/i, run: () => dogs('pug', 'pug') },
  { help: 'pug bomb [N]', re: /^pug bomb(?: (\d+))?$/i, run: (m) => dogs('pug', 'pug', m[1] ?? 5) },
  { help: 'corgi me', re: /^corgi(?: me)?$/i, run: () => dogs('pembroke', 'corgi') },
  { help: 'corgi bomb [N]', re: /^corgi bomb(?: (\d+))?$/i, run: (m) => dogs('pembroke', 'corgi', m[1] ?? 5) },
  { help: 'beer me', re: /^beer me$/i, run: () => pick(BEERS) },
  { help: 'flip', re: /^flip\b/i, run: () => pick(FLIPS) },
  {
    help: 'xkcd [random | number]',
    re: /^xkcd(?: (current|random|\d+))?$/i,
    run: (m) => xkcd((m[1] ?? 'current').toLowerCase()),
  },
  { help: 'image me <query>', re: /^(?:image|img)(?: me)? (.+)$/i, run: (m) => giphy(m[1]) },
  { help: 'animate me <query>', re: /^animate(?: me)? (.+)$/i, run: (m) => giphy(m[1]) },
  { help: 'youtube me <query>', re: /^(?:youtube|yt)(?: me)? (.+)$/i, run: (m) => youtube(m[1]) },
  { help: 'map me <place>', re: /^map(?: me)? (.+)$/i, run: (m) => mapUrl(m[1]) },
  {
    help: 'directions from <a> to <b>',
    re: /^directions from (.+) to (.+)$/i,
    run: (m) =>
      m[1].toLowerCase() === m[2].toLowerCase() ? "Now you're just being silly." : directionsUrl(m[1], m[2]),
  },
  { help: 'the rules', re: /^(?:what are )?the (?:three |3 )?(?:rules|laws)\??$/i, run: () => RULES },
  { help: 'ping', re: /^ping$/i, run: () => 'PONG' },
  { help: 'time', re: /^time$/i, run: () => `Server time is: ${new Date()}` },
  { help: 'echo <text>', re: /^echo ([\s\S]+)$/i, run: (m) => escape(m[1]) },
];

// Answered whenever they appear in a channel the bot is in.
export const listeners = [
  { help: 'dinner?', re: /^dinner\?$/i, run: dinner },
  { help: 'ship it', re: /\bship\s*it\b/i, run: () => pick(SQUIRRELS) },
];

function helpText() {
  const list = (items) => items.map((c) => `• \`${escape(c.help)}\``).join('\n');
  return `*Talk to me:*\n${list(commands)}\n\n*Or just say:*\n${list(listeners)}`;
}
