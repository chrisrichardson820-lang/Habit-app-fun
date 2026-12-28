import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

let grandpaVoiceCache: Buffer | null = null;
let grandpaVoiceInflight: Promise<Buffer> | null = null;

async function generateGrandpaEmptyVoice(): Promise<Buffer> {
  if (grandpaVoiceCache) return grandpaVoiceCache;
  if (grandpaVoiceInflight) return grandpaVoiceInflight;

  grandpaVoiceInflight = (async () => {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-tts',
      input: [
        {
          type: 'text',
          text: 'Get a new one. Then hit the road, dude.',
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Normal-paced, slightly crabby old white American grandfather in his late 70s, mildly raspy realistic older man voice, dryly annoyed and grumbly yet clear and conversational, no cartoon exaggeration, no rushing',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: 'Charon',
          },
        ],
      },
      store: false,
    });

    const base64 = interaction.output_audio?.data;
    if (!base64) {
      throw new Error('No audio returned by TTS model');
    }
    const wav = Buffer.from(base64, 'base64');
    if (wav.byteLength < 64) {
      throw new Error('Generated audio clip was empty');
    }
    grandpaVoiceCache = wav;
    return wav;
  })();

  try {
    return await grandpaVoiceInflight;
  } finally {
    grandpaVoiceInflight = null;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const SEARCH_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHE_ENTRIES = 600;
const MAX_TOKEN_ENTRIES = 3600;
const MAX_IMAGE_BYTES_CACHE = 180;
const MAX_CONCURRENT_SEARCHES = 4;

interface ImageCandidateMeta {
  url: string;
  title: string;
  source: string;
}

interface SearchCacheEntry {
  brand: string;
  category: string;
  images: ImageCandidateMeta[];
  fetchedAt: number;
}

interface StoredImageRef {
  primaryUrl: string;
  fallbackUrl: string;
  cachedBytes?: Buffer;
  cachedType?: string;
}

interface RawCandidate {
  primaryUrl: string;
  fallbackUrl: string;
  title: string;
  source: string;
  score: number;
}

const searchCache = new Map<string, SearchCacheEntry>();
const inflightSearches = new Map<string, Promise<SearchCacheEntry>>();
const tokenMap = new Map<string, StoredImageRef>();
const imageByteCacheOrder: string[] = [];

// Remember if DDG challenged us recently so we don't stall waiting for it
let ddgCooldownUntil = 0;

function setBoundedMap<K, V>(map: Map<K, V>, key: K, value: V, limit: number) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

function cacheImageBytes(token: string, entry: StoredImageRef, bytes: Buffer, contentType: string) {
  entry.cachedBytes = bytes;
  entry.cachedType = contentType;
  const existingIdx = imageByteCacheOrder.indexOf(token);
  if (existingIdx !== -1) imageByteCacheOrder.splice(existingIdx, 1);
  imageByteCacheOrder.push(token);
  while (imageByteCacheOrder.length > MAX_IMAGE_BYTES_CACHE) {
    const oldestToken = imageByteCacheOrder.shift();
    if (!oldestToken) break;
    const oldEntry = tokenMap.get(oldestToken);
    if (oldEntry) {
      delete oldEntry.cachedBytes;
      delete oldEntry.cachedType;
    }
  }
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (
    lower.startsWith('fe8') ||
    lower.startsWith('fe9') ||
    lower.startsWith('fea') ||
    lower.startsWith('feb')
  ) {
    return true;
  }
  if (lower.startsWith('ff')) return true;
  const v4Mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (v4Mapped) return isPrivateOrReservedIpv4(v4Mapped[1]);
  return false;
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateOrReservedIpv4(ip);
  if (family === 6) return isPrivateOrReservedIpv6(ip);
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Blocked URL scheme');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Blocked local hostname');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Blocked private IP literal');
    return parsed;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('Blocked non-public DNS resolution');
  }
  return parsed;
}

async function safeFetch(rawUrl: string, options: RequestInit & { maxBytes?: number } = {}) {
  const maxBytes = options.maxBytes ?? MAX_IMAGE_BYTES;
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= 3; hop++) {
    const validated = await validatePublicUrl(currentUrl);
    const res = await fetch(validated.toString(), {
      ...options,
      redirect: 'manual',
      signal: options.signal ?? AbortSignal.timeout(6500),
      headers: {
        Accept: 'image/*,*/*;q=0.8',
        ...(options.headers ?? {}),
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Redirect missing Location header');
      currentUrl = new URL(location, validated).toString();
      continue;
    }
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error('Response too large');
    }
    const reader = res.body?.getReader();
    if (!reader) throw new Error('Empty upstream body');
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error('Stream exceeded size cap');
        }
        chunks.push(value);
      }
    }
    return {
      headers: res.headers,
      body: Buffer.concat(chunks, total),
    };
  }
  throw new Error('Too many redirects');
}

let activeSearches = 0;
const searchWaiters: Array<() => void> = [];

async function acquireSearchSlot(): Promise<void> {
  if (activeSearches >= MAX_CONCURRENT_SEARCHES) {
    await new Promise<void>((resolve) => searchWaiters.push(resolve));
  }
  activeSearches++;
}

function releaseSearchSlot(): void {
  activeSearches = Math.max(0, activeSearches - 1);
  const next = searchWaiters.shift();
  if (next) next();
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#8211;|&#8212;/g, '-').trim();
}

function brandTokens(brand: string): string[] {
  const stop = new Set(['the', 'and', 'thca', 'delta', 'pod', 'pods', 'my', 'magnetic', 'premium', 'extracts', 'carts', 'cart', 'farms', 'labs']);
  const all = brand
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  const filtered = all.filter((w) => !stop.has(w));
  return filtered.length > 0 ? filtered : all;
}

function scoreProduct(title: string, imageUrl: string, brand: string, category: string): number {
  const lowerTitle = title.toLowerCase();
  const lowerUrl = imageUrl.toLowerCase();
  const lowerBrand = brand.toLowerCase().trim();
  const coreTokens = brandTokens(brand);

  let score = 0;
  let matchedTokens = 0;

  if (lowerTitle.includes(lowerBrand)) {
    score += 60;
    matchedTokens = coreTokens.length;
  } else {
    for (const token of coreTokens) {
      if (lowerTitle.includes(token)) {
        score += 22;
        matchedTokens++;
      } else if (lowerUrl.includes(token)) {
        score += 8;
        matchedTokens += 0.5;
      }
    }
  }

  // Require real brand relevance unless it's the diffuser or Slushy->Slush alias
  if (lowerBrand === 'slushy') {
    if (!/slush/i.test(lowerTitle)) return -100;
    score += 40;
  } else if (!lowerBrand.includes('diffuser') && matchedTokens === 0) {
    return -100;
  }

  // Prefer actual vape / cart / disposable / pod products over cones/gummies/bags/shirts
  if (/disposable|vape|cartridge|cart\b|pod\b|battery|device|pen\b|diffuser|live resin|liquid diamonds/i.test(lowerTitle)) {
    score += 25;
  }
  if (/gumm|mushroom|mmelt|chocolate|edible|cone|rolling paper|smell proof|stash shack|downstem|14\.5mm|18mm|banger|ash catcher|maintenance kit|cleaning|bag\b|shirt|hoodie|charger|bundle|lighter|tray|grinder|ashtray|bong|pipe/i.test(lowerTitle)) {
    return -100;
  }
  if (/torch\b/i.test(lowerTitle) && !lowerBrand.includes('torch')) {
    return -100;
  }
  if (category.toLowerCase().includes('510') && /cart|510|cartridge|battery/i.test(lowerTitle)) {
    score += 15;
  }
  if (category.toLowerCase().includes('pod') && /pod|era|kit/i.test(lowerTitle)) {
    score += 15;
  }
  if (category.toLowerCase().includes('delta 8') && /delta[\s-]?8|d8/i.test(lowerTitle)) {
    score += 18;
  }
  if (category.toLowerCase().includes('thca') && /thca|thc-a/i.test(lowerTitle)) {
    score += 18;
  }
  if (category.toLowerCase().includes('light-up') && /slush|zlush|disposable|vape/i.test(lowerTitle)) {
    score += 12;
  }
  if (/\.png(\?|$)/i.test(imageUrl)) score += 6;
  return score;
}

function normalizeStoreUrl(raw: string | undefined): string {
  if (!raw) return '';
  if (raw.startsWith('//')) return `https:${raw}`;
  return raw;
}

async function queryShopifySuggest(
  host: string,
  query: string,
  brand: string,
  category: string
): Promise<RawCandidate[]> {
  const url = `https://${host}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=8`;
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    resources?: {
      results?: {
        products?: Array<{
          title?: string;
          image?: string;
          featured_image?: { url?: string };
        }>;
      };
    };
  };
  const products = data?.resources?.results?.products ?? [];
  const out: RawCandidate[] = [];
  for (const p of products) {
    const img = normalizeStoreUrl(p.image || p.featured_image?.url);
    const title = stripHtml(p.title || brand);
    if (!img) continue;
    const score = scoreProduct(title, img, brand, category);
    if (score > -50) {
      out.push({
        primaryUrl: img,
        fallbackUrl: '',
        title,
        source: host.replace(/^www\./, ''),
        score,
      });
    }
  }
  return out;
}

async function queryWooStore(
  host: string,
  query: string,
  brand: string,
  category: string
): Promise<RawCandidate[]> {
  const url = `https://${host}/wp-json/wc/store/v1/products?search=${encodeURIComponent(query)}&per_page=8`;
  const res = await fetch(url, {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) return [];
  const products = (await res.json()) as Array<{
    name?: string;
    images?: Array<{ src?: string; thumbnail?: string }>;
  }>;
  if (!Array.isArray(products)) return [];
  const out: RawCandidate[] = [];
  for (const p of products) {
    const img = normalizeStoreUrl(p.images?.[0]?.src || p.images?.[0]?.thumbnail);
    const thumb = normalizeStoreUrl(p.images?.[0]?.thumbnail);
    const title = stripHtml(p.name || brand);
    if (!img) continue;
    const score = scoreProduct(title, img, brand, category);
    if (score > -50) {
      out.push({
        primaryUrl: img,
        fallbackUrl: thumb,
        title,
        source: host.replace(/^www\./, ''),
        score,
      });
    }
  }
  return out;
}

async function queryDuckDuckGoFallback(
  query: string,
  brand: string,
  category: string
): Promise<RawCandidate[]> {
  if (Date.now() < ddgCooldownUntil) return [];
  try {
    const pageRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
      {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!pageRes.ok) return [];
    const html = await pageRes.text();
    const vqdMatch =
      html.match(/vqd=([0-9-]+)/) ||
      html.match(/vqd="([0-9-]+)"/) ||
      html.match(/vqd%3D([0-9-]+)/);
    if (!vqdMatch?.[1]) return [];

    const imgRes = await fetch(
      `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqdMatch[1])}&f=,,,&p=1`,
      {
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'application/json',
          Referer: 'https://duckduckgo.com/',
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (imgRes.status === 202 || imgRes.status === 403 || imgRes.status === 429) {
      ddgCooldownUntil = Date.now() + 10 * 60 * 1000;
      return [];
    }
    if (!imgRes.ok) return [];
    const payload = (await imgRes.json()) as {
      results?: Array<{ title?: string; image?: string; thumbnail?: string; url?: string }>;
    };
    const out: RawCandidate[] = [];
    for (const item of payload.results ?? []) {
      const img = normalizeStoreUrl(item.image || item.thumbnail);
      const thumb = normalizeStoreUrl(item.thumbnail);
      if (!img) continue;
      if (/shutterstock|alamy|getty|istock|depositphotos|dreamstime|123rf|vecteezy|pinterest|pinimg/i.test(img)) {
        continue;
      }
      const title = stripHtml(item.title || brand);
      let source = '';
      try {
        source = new URL(item.url || img).hostname.replace(/^www\./, '');
      } catch {
        source = '';
      }
      const score = scoreProduct(title, img, brand, category) - 5;
      if (score > -20) {
        out.push({ primaryUrl: img, fallbackUrl: thumb, title, source, score });
      }
    }
    return out;
  } catch {
    return [];
  }
}

function registerToken(primaryUrl: string, fallbackUrl: string): string {
  const token = crypto.randomBytes(12).toString('base64url');
  setBoundedMap(tokenMap, token, { primaryUrl, fallbackUrl }, MAX_TOKEN_ENTRIES);
  return token;
}

async function resolveBrandImages(
  brand: string,
  category: string,
  forceRefresh: boolean
): Promise<SearchCacheEntry> {
  const cacheKey = `${brand.toLowerCase()}::${category.toLowerCase()}`;
  if (!forceRefresh) {
    const cached = searchCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < SEARCH_CACHE_TTL_MS && cached.images.length > 0) {
      return cached;
    }
    const inflight = inflightSearches.get(cacheKey);
    if (inflight) return inflight;
  }

  const job = (async () => {
    await acquireSearchSlot();
    try {
      const lowerCat = category.toLowerCase();
      const lowerBrand = brand.toLowerCase();
      const searchTerm = lowerBrand.includes('diffuser')
        ? 'essential oil diffuser'
        : lowerBrand === 'slushy'
          ? 'slush disposable'
          : brand.replace(/\b(magnetic|pod|pods|delta 8|thca)\b/gi, '').trim() || brand;

      const tasks: Array<Promise<RawCandidate[]>> = [];

      if (lowerCat.includes('nicotine')) {
        tasks.push(
          queryWooStore('www.vapepapa.com', searchTerm, brand, category),
          queryShopifySuggest('www.dopeboo.com', searchTerm, brand, category)
        );
      } else if (lowerBrand.includes('diffuser') || lowerCat.includes('doctor')) {
        tasks.push(
          queryShopifySuggest('www.smokecartel.com', 'aromatherapy diffuser', brand, category),
          queryShopifySuggest('www.dopeboo.com', 'diffuser', brand, category)
        );
      } else if (lowerCat.includes('pod')) {
        tasks.push(
          queryShopifySuggest('www.dopeboo.com', searchTerm, brand, category),
          queryShopifySuggest('www.smokecartel.com', searchTerm, brand, category),
          queryShopifySuggest('everything420.com', searchTerm, brand, category)
        );
      } else if (lowerBrand.includes('3chi')) {
        tasks.push(
          queryWooStore('www.3chi.com', 'vape cartridge', brand, category),
          queryShopifySuggest('www.dopeboo.com', searchTerm, brand, category),
          queryWooStore('greatcbdshop.com', searchTerm, brand, category)
        );
      } else {
        tasks.push(
          queryShopifySuggest('www.dopeboo.com', searchTerm, brand, category),
          queryShopifySuggest('everything420.com', searchTerm, brand, category),
          queryWooStore('greatcbdshop.com', searchTerm, brand, category),
          queryWooStore('www.vapepapa.com', searchTerm, brand, category)
        );
      }

      const settled = await Promise.allSettled(tasks);
      const candidates: RawCandidate[] = [];
      for (const r of settled) {
        if (r.status === 'fulfilled') candidates.push(...r.value);
      }

      // If no strong product matches came from store APIs, try a single gentle DDG fallback
      const bestScore = candidates.reduce((m, c) => Math.max(m, c.score), -999);
      if (candidates.length === 0 || bestScore < 15) {
        const ddgQuery = lowerBrand.includes('diffuser')
          ? 'aromatherapy essential oil diffuser product'
          : `${brand} vape product`;
        const ddgResults = await queryDuckDuckGoFallback(ddgQuery, brand, category);
        candidates.push(...ddgResults);
      }

      const seenUrls = new Set<string>();
      const deduped = candidates
        .filter((c) => c.score > 0 && Boolean(c.primaryUrl))
        .sort((a, b) => b.score - a.score)
        .filter((c) => {
          if (seenUrls.has(c.primaryUrl)) return false;
          seenUrls.add(c.primaryUrl);
          return true;
        })
        .slice(0, 6);

      const images: ImageCandidateMeta[] = deduped.map((c) => {
        const token = registerToken(c.primaryUrl, c.fallbackUrl);
        return {
          url: `/api/image-proxy/${token}`,
          title: c.title,
          source: c.source,
        };
      });

      const entry: SearchCacheEntry = {
        brand,
        category,
        images,
        fetchedAt: Date.now(),
      };
      if (images.length > 0) {
        setBoundedMap(searchCache, cacheKey, entry, MAX_CACHE_ENTRIES);
      }
      return entry;
    } finally {
      releaseSearchSlot();
      inflightSearches.delete(cacheKey);
    }
  })();

  inflightSearches.set(cacheKey, job);
  return job;
}

const app = express();
app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/grandpa-empty-voice', async (_req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'Grandpa voice service is unavailable' });
    return;
  }
  try {
    const wav = await generateGrandpaEmptyVoice();
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(wav);
  } catch (err) {
    const status = (err as { status?: number })?.status;
    console.error('Failed to generate grandpa empty voice:', err);
    res.status(status === 429 ? 429 : 502).json({
      error: 'Unable to generate grandpa voice right now',
    });
  }
});

app.get('/api/brand-image', async (req, res) => {
  const brand = typeof req.query.brand === 'string' ? req.query.brand.trim().slice(0, 80) : '';
  const category =
    typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 60) : '';
  const refresh = req.query.refresh === '1';

  if (!brand) {
    res.status(400).json({ error: 'Missing brand parameter' });
    return;
  }

  try {
    const result = await resolveBrandImages(brand, category, refresh);
    res.setHeader('Cache-Control', refresh ? 'no-store' : 'public, max-age=3600');
    res.json({
      brand: result.brand,
      category: result.category,
      images: result.images,
    });
  } catch {
    res.status(502).json({ error: 'Unable to source brand image right now', images: [] });
  }
});

app.get('/api/image-proxy/:token', async (req, res) => {
  const token = req.params.token;
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(token)) {
    res.status(400).send('Invalid image token');
    return;
  }

  const stored = tokenMap.get(token);
  if (!stored) {
    res.status(404).send('Image expired');
    return;
  }

  if (stored.cachedBytes && stored.cachedType) {
    res.setHeader('Content-Type', stored.cachedType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(stored.cachedBytes);
    return;
  }

  const urlsToTry = [stored.primaryUrl, stored.fallbackUrl].filter(
    (u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx
  );

  for (const candidateUrl of urlsToTry) {
    try {
      const upstream = await safeFetch(candidateUrl, {
        maxBytes: MAX_IMAGE_BYTES,
        signal: AbortSignal.timeout(6500),
      });
      const rawType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_TYPES.has(rawType)) continue;
      if (upstream.body.byteLength < 256) continue;
      cacheImageBytes(token, stored, upstream.body, rawType);
      res.setHeader('Content-Type', rawType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(upstream.body);
      return;
    } catch {
      // try fallback URL
    }
  }

  res.status(502).send('Image unavailable');
});

async function start() {
  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
