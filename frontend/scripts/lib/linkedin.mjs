/** Lógica pura del autopost a LinkedIn (testeable sin red). Las fechas van en hora de Ecuador (UTC-5). */

const EC_OFFSET_MS = 5 * 60 * 60 * 1000;

/** Fecha AAAA-MM-DD en hora de Ecuador. */
export function ecDate(date = new Date()) {
  return new Date(date.getTime() - EC_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Videos de YouTube publicados AYER (hora Ecuador), del más antiguo al más nuevo.
 * El workflow corre una vez al día, así que cada video entra en exactamente una corrida.
 */
export function youtubeDue(videos, today) {
  const yesterday = addDays(today, -1);
  return videos
    .filter((v) => ecDate(new Date(v.published)) === yesterday)
    .sort((a, b) => a.published.localeCompare(b.published));
}

/** Entradas de la cola programadas para hoy. */
export function queueDue(queue, today) {
  return queue.filter((item) => item.publishAt === today);
}

/**
 * Convierte texto normal al formato "little text" de la Posts API de LinkedIn:
 * escapa los caracteres reservados y convierte #palabra en hashtag real.
 */
export function toLittleText(text) {
  return text
    .split(/(#[\p{L}\p{N}]+)/u)
    .map((part, i) =>
      i % 2 === 1 ? `{hashtag|\\#|${part.slice(1)}}` : part.replace(/[\\|{}@[\]()<>#*_~]/g, (c) => `\\${c}`),
    )
    .join('');
}

export function youtubeCommentary(video) {
  const kind = video.isShort ? 'short' : 'video';
  const title = video.title.replace(/\s*#shorts\b/gi, '').trim();
  return `Nuevo ${kind} en mi canal de YouTube: ${title}\n\n#DesarrolloWeb #FullStack`;
}

/** Valida una entrada de la cola; devuelve la lista de problemas (vacía si está bien). */
export function validateQueueItem(item) {
  const errors = [];
  if (!item.id) errors.push('falta id');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.publishAt ?? '')) errors.push('publishAt debe ser AAAA-MM-DD');
  if (!item.text || item.text.length > 3000) errors.push('text vacío o de más de 3000 caracteres');
  if (item.video && !/^https:\/\//.test(item.video)) errors.push('video debe ser una URL https');
  if (item.link && !/^https:\/\//.test(item.link)) errors.push('link debe ser una URL https');
  if (item.video && item.link) errors.push('usa video o link, no ambos');
  if ((item.video || item.link) && !item.title) errors.push('un video o enlace necesita title');
  if (item.link && !item.thumb && !youtubeId(item.link)) errors.push('un link que no es de YouTube necesita thumb');
  return errors;
}

/** ID de un enlace de YouTube (watch, youtu.be o shorts); null si no lo es. */
export function youtubeId(url) {
  return /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url ?? '')?.[1] ?? null;
}
