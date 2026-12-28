// What Steady asks YouTube for: new videos of the channels in app/videos.js, and the results of a search. The new ones come
// from YouTube's public feeds and need nothing. The search is Google's own (YouTube Data API v3) and needs a key of yours, which
// stays in the data folder and is sent to nobody but Google.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CHANNELS } from './app/videos.js';

const API = process.env.YOUTUBE_API_URL || 'https://www.googleapis.com/youtube/v3', FEED = process.env.YOUTUBE_FEED_URL || 'https://www.youtube.com/feeds/videos.xml', DAY = 864e5;
const CALM = /#shorts|\b(trailer|teaser|showreels?|livestream|full episode|summit|sponsored|giveaway)\b/i;
// Music belongs to somebody, so it isn't offered. YouTube files most of it under category 10, and the titles give away the rest
const MUSIC = /\b(official (music |lyric(al)? )?(video|audio)|lyric(s|al)?( video)?|music video|(full|audio|video) songs?|songs? (full|audio|video)|karaoke|juke ?box|slowed|8d audio|full album|bhajan|dj remix)\b/i;
const isMusic = v => v.cat === '10' || / - Topic$|VEVO$/.test(v.by) || MUSIC.test(v.title);
const secsOf = d => { const [, a, h, m, s] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(d || '') || []; return (+a || 0) * 86400 + (+h || 0) * 3600 + (+m || 0) * 60 + (+s || 0); };
const plain = s => s.replace(/&(amp|quot|lt|gt|#39);/g, (_, c) => ({ amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'" })[c]);
const get = async (url, headers = {}) => { const r = await fetch(url, { headers: { 'Accept-Language': 'en', ...headers }, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`${r.status}`); return r.text(); };
async function each(list, n, f) { const l = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (l.length) await f(l.shift()).catch(() => {}); })); }

export function tube(DATA, page) { // DATA: the data folder. page(): Steady's own address, which YouTube's player asks for
  const KEY = join(DATA, 'youtube-key.txt'), CACHE = join(DATA, 'videos.json'); let cache = null, busy = null, tried = 0, turn = 0; const found = new Map();
  const key = () => readFile(KEY, 'utf8').then(s => s.trim(), () => '');

  // Google's answer, or an error whose message says what is wrong: key, off, limit or net
  async function ask(what, params, k) {
    let r, j; try { r = await fetch(`${API}/${what}?${new URLSearchParams(params)}`, { headers: { 'X-Goog-Api-Key': k }, signal: AbortSignal.timeout(12000) }); j = await r.json(); } catch { throw new Error('net'); }
    if (r.ok) return j; const all = JSON.stringify(j);
    throw new Error(/quota|rateLimit|RESOURCE_EXHAUSTED/i.test(all) ? 'limit' : /accessNotConfigured|SERVICE_DISABLED/.test(all) ? 'off' : r.status < 500 ? 'key' : 'net');
  }
  async function details(ids, k) { // length, kind and whether other programs may play it, for up to 50 videos
    const j = await ask('videos', { part: 'snippet,contentDetails,status', id: ids.join(), maxResults: 50, fields: 'items(id,snippet(title,channelTitle,categoryId,publishedAt,liveBroadcastContent),contentDetails(duration,contentRating(ytRating)),status(embeddable))' }, k);
    return new Map((j.items || []).map(({ id, snippet: s, contentDetails: d, status: t }) => [id, { id, title: s.title, by: s.channelTitle, at: +new Date(s.publishedAt), cat: s.categoryId, secs: secsOf(d.duration), ok: t.embeddable !== false && s.liveBroadcastContent !== 'live' && s.liveBroadcastContent !== 'upcoming' && d.contentRating?.ytRating !== 'ytAgeRestricted' }]));
  }

  /* ---------- new videos ---------- */
  const load = async () => cache ||= await readFile(CACHE, 'utf8').then(JSON.parse).catch(() => ({ at: 0, list: [] }));
  const recent = () => cache.list.filter(v => v.ok && v.secs >= 120 && v.secs <= 1245 && Date.now() - v.at < 60 * DAY && !isMusic(v)).map(({ id, secs, title, by, at, topic }) => ({ id, secs, title, by, at, topic }));
  async function refresh() {
    const mine = turn, known = new Map(cache.list.map(v => [v.id, v])), list = []; tried = Date.now();
    await each(Object.entries(CHANNELS).flatMap(([topic, l]) => Object.entries(l).map(([id, by]) => ({ topic, id, by }))), 10, async ({ topic, id, by }) => {
      const xml = await get(`${FEED}?playlist_id=UULF${id.slice(2)}`).catch(() => get(`${FEED}?channel_id=${id}`)); // UULF: without the Shorts
      for (const m of [...xml.matchAll(/<yt:videoId>([\w-]{11})<[\s\S]*?<title>([^<]*)<[\s\S]*?<published>([^<]*)</g)].slice(0, 6)) {
        const at = +new Date(m[3]), title = plain(m[2]).split(' | ')[0].replace(` - ${by}`, '').trim(); if (Date.now() - at < 60 * DAY && !CALM.test(m[2])) list.push({ ...known.get(m[1]), id: m[1], title, by, at, topic });
      }
    });
    if (!list.length) return; const k = await key(), open = list.filter(v => !v.secs);
    if (k) await each(Array.from({ length: Math.ceil(open.length / 50) }, (_, i) => open.slice(i * 50, i * 50 + 50)), 2, async l => { const d = await details(l.map(v => v.id), k); for (const v of l) { const x = d.get(v.id); if (x) Object.assign(v, { secs: x.secs, ok: x.ok, cat: x.cat }); } });
    else await each(open, 8, async v => { const p = await get(`https://www.youtube-nocookie.com/embed/${v.id}`, { Referer: page() }); v.secs = +(/videoDurationSeconds\\?":\\?"(\d+)/.exec(p)?.[1] || 0); v.ok = /previewPlayabilityStatus\\?":\{\\?"status\\?":\\?"OK/.test(p); }); // the page of YouTube's player knows them too
    if (mine !== turn) return; cache = { at: Date.now(), list }; if (existsSync(DATA)) await writeFile(CACHE, JSON.stringify(cache));
  }
  // At once what is known, and in the background a look for newer ones, at most every six hours
  async function news() {
    await load(); if (Date.now() - cache.at > DAY / 4 && Date.now() - tried > 6e5) busy ||= refresh().catch(() => {}).finally(() => { busy = null; });
    if (busy && !recent().length) await busy; return recent();
  }

  /* ---------- search ---------- */
  async function search(q) {
    const k = await key(); if (!k) return { error: 'none' }; const id = q.trim().toLowerCase(); if (found.has(id)) return found.get(id);
    try {
      const j = await ask('search', { part: 'id', type: 'video', q, maxResults: 50, videoEmbeddable: 'true', videoSyndicated: 'true', safeSearch: 'moderate' }, k), ids = (j.items || []).map(x => x.id.videoId).filter(Boolean);
      const d = ids.length ? await details(ids, k) : new Map(), all = ids.map(i => d.get(i)).filter(Boolean), top = all.slice(0, 10), music = top.length > 0 && top.filter(isMusic).length * 2 >= top.length;
      const out = { music, list: music ? [] : all.filter(v => v.ok && v.secs >= 60 && !isMusic(v) && !/#shorts/i.test(v.title)).map(({ id, secs, title, by, at }) => ({ id, secs, title, by, at })) };
      if (found.size > 60) found.clear(); found.set(id, out); return out;
    } catch (e) { return { error: /^(key|off|limit)$/.test(e.message) ? e.message : 'net' }; }
  }
  async function setKey(k) { // it is tried out before it is kept
    if (!k) { await rm(KEY, { force: true }); return { ok: true }; } if (!/^[\w.-]{20,200}$/.test(k)) return { error: 'key' };
    try { await ask('videos', { part: 'id', id: 'aircAruvnKk' }, k); } catch (e) { return { error: e.message }; }
    await mkdir(DATA, { recursive: true }); await writeFile(KEY, k); return { ok: true };
  }
  return { news, search, setKey, has: () => existsSync(KEY), forget() { turn++; cache = null; found.clear(); } };
}
