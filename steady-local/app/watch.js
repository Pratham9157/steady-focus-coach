// Videos for a break: which ones to offer (Steady's own are in videos.js, the new ones and the search come from tube.mjs), and the player itself. It is YouTube's own player in
// a frame that gets no cookies, can't open anything else and is taken away when the video ends, so nothing is suggested after it.
import { TOPICS, VIDEOS } from './videos.js';

const TUBE = 'https://www.youtube-nocookie.com';
const ALL = Object.entries(VIDEOS).flatMap(([topic, l]) => l.map(([id, secs, title, by]) => ({ id, secs, title, by, topic })));
const LIKES = { // words in "Break interests" (Settings) that point to a topic
  tech: /\b(ai|tech\w*|cod\w+|program\w*|software|comput\w*|robot\w*|start-?ups?|business|data|math\w*|machine)\b/i,
  mind: /\b(self|habits?|mind\w*|psycholog\w*|books?|read\w*|stoic\w*|philosoph\w*|productiv\w*|disciplin\w*|character|motivat\w*|sleep|focus|learn\w*)\b/i,
  world: /\b(scien\w*|space|histor\w*|geograph\w*|engineer\w*|physics|chemi\w*|curio\w*|facts?|astronom\w*|biolog\w*)\b/i,
  nature: /\b(nature|animals?|wild\w*|ocean|sea|travel\w*|birds?|forest|outdoors?|plants?|garden\w*)\b/i,
  move: /\b(yoga|stretch\w*|fitness|exercise\w*|workouts?|gym|health\w*|sports?|meditat\w*|breath\w*)\b/i,
  fun: /\b(films?|movies?|animat\w*|art|draw\w*|paint\w*|crafts?|design\w*|comedy|fun\w*|cook\w*)\b/i,
};
const any = l => l[Math.floor(Math.random() * l.length)];

/* Four videos that fit into the break, two of them new if there are any you haven't been offered. gone: those that no longer play. had: the ones already
   offered (longest ago first). None comes back before you had all the others. Without a topic, half of them follow your interests, no two are of the
   same kind, and none is music: one song easily turns into five. Music comes when you pick it or search for it */
export function suggest({ topic, min, interests, had, gone, news }) {
  const fits = v => !gone.includes(v.id) && (topic ? v.topic === topic : v.topic !== 'music') && v.secs <= min * 60 + 45, all = ALL.filter(fits), own = all.filter(v => !had.includes(v.id)), recent = news.filter(v => fits(v) && !had.includes(v.id)), likes = Object.keys(LIKES).filter(t => LIKES[t].test(interests)), picks = [];
  while (picks.length < 4) {
    const used = new Set(picks.map(v => v.topic)), rules = [v => !used.has(v.topic) && (picks.length > 1 || !likes.length || likes.includes(v.topic)), v => !used.has(v.topic), () => true]; let l = [];
    for (const lists of [picks.length % 2 ? [own, recent] : [recent, own], [all]]) for (const rule of topic ? [() => true] : rules) for (const from of lists) if (!l.length) l = from.filter(v => !picks.some(p => p.id === v.id) && rule(v));
    if (!l.length) break;
    const full = l.filter(v => v.secs > min * 24); // rather one that fills the break
    picks.push(had.includes(l[0].id) ? l.reduce((a, b) => had.indexOf(b.id) < had.indexOf(a.id) ? b : a) : any(full.length && Math.random() < .75 ? full : l));
  }
  return picks.sort(() => Math.random() - .5);
}
// What a search finds without a key: every word has to be in the title, the name or the topic
const FILLER = new Set('a an the of on in to for and or about with me some any video videos'.split(' ')), single = w => w.length > 3 && !w.endsWith('ss') ? w.replace(/ies$/, 'y').replace(/s$/, '') : w; // "black holes" also finds a black hole
export function find(q, news) {
  const said = q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), telling = said.filter(w => !FILLER.has(w)), words = telling.length ? telling : said;
  return words.length ? [...news, ...ALL].filter(v => { const all = `${v.title} ${v.by} ${TOPICS[v.topic]}${v.topic === 'music' ? ' songs' : ''}`.toLowerCase(); return words.every(w => all.includes(w) || all.includes(single(w))); }) : [];
}
// The results that fit into the break. When there are fewer than four, longer ones follow, up to 40 minutes
export function fitting(list, min, gone) {
  const l = list.filter(v => !gone.includes(v.id)), fits = l.filter(v => v.secs <= min * 60 + 45); return fits.length < 4 ? [...fits, ...l.filter(v => !fits.includes(v) && v.secs <= 2400)] : fits;
}
export { TOPICS };

/* Plays v inside box. on.playing(true or false), on.ended(), on.failed(why). Gives back what the page can do with it.
   The two talk by messages, so none of YouTube's own code runs in Steady's page */
export function play(box, v, { loud = 100, playing, ended, failed }) {
  const f = document.createElement('iframe'); let heard = false, began = false, is = false, over = false, level = loud;
  f.title = v.title; f.credentialless = true; f.allow = 'autoplay; fullscreen'; f.referrerPolicy = 'origin'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  f.src = `${TUBE}/embed/${v.id}?${new URLSearchParams({ autoplay: 1, enablejsapi: 1, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin })}`;
  const send = m => f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...m }), TUBE), tell = (func, ...args) => send({ event: 'command', func, args });
  const hello = setInterval(() => heard ? clearInterval(hello) : send({ event: 'listening' }), 250);
  const late = setTimeout(() => heard || end(failed, 'net'), 12000);
  function end(then, why) { if (over) return; over = true; clearInterval(hello); clearTimeout(late); removeEventListener('message', hear); if (document.fullscreenElement === f) document.exitFullscreen().catch(() => {}); f.remove(); then?.(why); }
  function hear(e) {
    if (e.source !== f.contentWindow || e.origin !== TUBE) return; let m; try { m = JSON.parse(e.data); } catch { return; }
    if (!heard) { heard = true; if (loud < 100) tell('setVolume', loud); }
    if (m.event === 'onError') return end(failed, 'gone');
    const i = m.info; if (!i || typeof i !== 'object') return;
    if (began && typeof i.volume === 'number') level = i.muted ? 0 : i.volume;
    const s = i.playerState; if (typeof s !== 'number') return; if (s === 0) return end(ended);
    if (s === 1) began = true; const now = s === 1 || (s === 3 && is); if (now !== is) { is = now; playing(is); }
  }
  addEventListener('message', hear); box.append(f);
  return { get level() { return level; }, get on() { return is; }, pause: () => tell('pauseVideo'), go: () => tell('playVideo'), stop: () => end() };
}
