#!/usr/bin/env node
/**
 * Publica en LinkedIn (perfil personal) con la API oficial, gratis:
 *   1. Los videos que subiste AYER a YouTube (feed RSS público), como enlace con miniatura.
 *   2. Las entradas de automation/linkedin-queue.json cuya fecha `publishAt` es HOY,
 *      con el MP4 subido como video nativo.
 *
 * Lo corre .github/workflows/linkedin-autopost.yml cada día a las 09:00 de Ecuador.
 * Variables: LINKEDIN_ACCESS_TOKEN (secret), LINKEDIN_PERSON_URN (opcional),
 * DRY_RUN=true (solo muestra), TODAY=AAAA-MM-DD (simular otra fecha), LINKEDIN_VERSION.
 * Configuración paso a paso: automation/README.md
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseYouTubeFeed } from './lib/youtube.mjs';
import { ecDate, queueDue, toLittleText, validateQueueItem, youtubeCommentary, youtubeDue, youtubeId } from './lib/linkedin.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE = path.join(ROOT, 'automation', 'linkedin-queue.json');
const YT_JSON = path.join(ROOT, 'src', 'data', 'generated', 'youtube.json');

const TOKEN = process.env.LINKEDIN_ACCESS_TOKEN;
const DRY = process.env.DRY_RUN === 'true';
const VERSION = process.env.LINKEDIN_VERSION || '202610';
const TODAY = process.env.TODAY || ecDate();
const API = 'https://api.linkedin.com';

if (!TOKEN && !DRY) {
  console.log('LINKEDIN_ACCESS_TOKEN no configurado; nada que hacer.');
  process.exit(0);
}

const auth = () => ({ Authorization: `Bearer ${TOKEN}` });

async function li(method, route, body) {
  const res = await fetch(API + route, {
    method,
    headers: {
      ...auth(),
      'LinkedIn-Version': VERSION,
      'X-Restli-Protocol-Version': '2.0.0',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new Error('401: el token de LinkedIn venció o no es válido. Renuévalo (automation/README.md).');
  if (!res.ok) throw new Error(`${res.status} ${method} ${route}: ${(await res.text()).slice(0, 400)}`);
  return res;
}

async function download(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`${res.status} al descargar ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function personUrn() {
  if (process.env.LINKEDIN_PERSON_URN) return process.env.LINKEDIN_PERSON_URN;
  const res = await fetch(`${API}/v2/userinfo`, { headers: auth() });
  if (!res.ok) throw new Error(`${res.status} /v2/userinfo: activa "Sign In with LinkedIn using OpenID Connect" o define LINKEDIN_PERSON_URN.`);
  return `urn:li:person:${(await res.json()).sub}`;
}

async function uploadImage(owner, bytes) {
  const init = await li('POST', '/rest/images?action=initializeUpload', { initializeUploadRequest: { owner } });
  const { uploadUrl, image } = (await init.json()).value;
  const put = await fetch(uploadUrl, { method: 'PUT', headers: auth(), body: bytes });
  if (!put.ok) throw new Error(`${put.status} al subir la imagen`);
  return image;
}

async function uploadVideo(owner, bytes) {
  const init = await li('POST', '/rest/videos?action=initializeUpload', {
    initializeUploadRequest: { owner, fileSizeBytes: bytes.length, uploadCaptions: false, uploadThumbnail: false },
  });
  const { video, uploadInstructions, uploadToken } = (await init.json()).value;
  const uploadedPartIds = [];
  for (const { uploadUrl, firstByte, lastByte } of uploadInstructions) {
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { ...auth(), 'Content-Type': 'application/octet-stream' },
      body: bytes.subarray(firstByte, lastByte + 1),
    });
    if (!put.ok) throw new Error(`${put.status} al subir una parte del video`);
    uploadedPartIds.push(put.headers.get('etag'));
  }
  await li('POST', '/rest/videos?action=finalizeUpload', {
    finalizeUploadRequest: { video, uploadToken: uploadToken ?? '', uploadedPartIds },
  });
  // Espera a que LinkedIn procese el video (máx. ~5 min).
  for (let i = 0; i < 30; i++) {
    const status = (await (await li('GET', `/rest/videos/${encodeURIComponent(video)}`)).json()).status;
    if (status === 'AVAILABLE') return video;
    if (status === 'PROCESSING_FAILED') throw new Error('LinkedIn no pudo procesar el video');
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error('El video sigue procesándose tras 5 minutos');
}

async function createPost(author, text, content) {
  const res = await li('POST', '/rest/posts', {
    author,
    commentary: toLittleText(text),
    visibility: 'PUBLIC',
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    content,
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
  });
  return res.headers.get('x-restli-id');
}

async function youtubeVideos() {
  const cached = JSON.parse(await readFile(YT_JSON, 'utf8'));
  const channelId = process.env.YT_CHANNEL_ID || cached.channel?.id;
  if (!channelId) throw new Error('sin channelId de YouTube');
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`${res.status} al leer el feed de YouTube`);
  return parseYouTubeFeed(await res.text()).videos;
}

// ── Plan del día ──
const queue = JSON.parse(await readFile(QUEUE, 'utf8'));
for (const item of queue) {
  const errors = validateQueueItem(item);
  if (errors.length) throw new Error(`Cola inválida (${item.id ?? '?'}): ${errors.join(', ')}`);
}

let ytDue = [];
try {
  ytDue = youtubeDue(await youtubeVideos(), TODAY);
} catch (err) {
  console.warn(`⚠ YouTube no disponible (${err.message}); sigo con la cola.`);
}
const qDue = queueDue(queue, TODAY);

console.log(`Fecha (Ecuador): ${TODAY} · YouTube: ${ytDue.length} · Cola: ${qDue.length}${DRY ? ' · DRY RUN' : ''}`);
if (ytDue.length + qDue.length === 0) process.exit(0);

if (DRY) {
  for (const v of ytDue) console.log(`\n[YouTube] https://youtu.be/${v.id}\n${youtubeCommentary(v)}`);
  for (const q of qDue) console.log(`\n[Cola: ${q.id}] ${q.video ?? q.link ?? '(solo texto)'}\n${q.text}`);
  process.exit(0);
}

const author = await personUrn();
let failed = 0;

for (const v of ytDue) {
  try {
    const thumbnail = await uploadImage(author, await download(v.thumb));
    const id = await createPost(author, youtubeCommentary(v), {
      article: { source: `https://www.youtube.com/watch?v=${v.id}`, title: v.title, thumbnail },
    });
    console.log(`✓ YouTube ${v.id} publicado (${id})`);
  } catch (err) {
    failed++;
    console.error(`✗ YouTube ${v.id}: ${err.message}`);
  }
}

for (const q of qDue) {
  try {
    let content;
    if (q.video) {
      content = { media: { title: q.title, id: await uploadVideo(author, await download(q.video)) } };
    } else if (q.link) {
      const thumbUrl = q.thumb ?? `https://i.ytimg.com/vi/${youtubeId(q.link)}/hqdefault.jpg`;
      const thumbnail = await uploadImage(author, await download(thumbUrl));
      content = { article: { source: q.link, title: q.title, thumbnail } };
    }
    const id = await createPost(author, q.text, content);
    console.log(`✓ Cola ${q.id} publicada (${id})`);
  } catch (err) {
    failed++;
    console.error(`✗ Cola ${q.id}: ${err.message}`);
  }
}

if (failed) process.exit(1);
