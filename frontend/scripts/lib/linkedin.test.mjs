import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addDays, ecDate, queueDue, toLittleText, validateQueueItem, youtubeCommentary, youtubeDue, youtubeId } from './linkedin.mjs';

describe('fechas en hora de Ecuador', () => {
  it('ecDate resta 5 horas a UTC', () => {
    expect(ecDate(new Date('2026-12-02T04:59:00Z'))).toBe('2026-12-01');
    expect(ecDate(new Date('2026-12-02T05:00:00Z'))).toBe('2026-12-02');
  });
  it('addDays cruza meses y años', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
  });
});

describe('qué se publica hoy', () => {
  const videos = [
    { id: 'b', published: '2026-12-01T20:00:00+00:00' },
    { id: 'a', published: '2026-12-01T06:00:00+00:00' },
    { id: 'x', published: '2026-12-01T03:00:00+00:00' }, // 30-nov en Ecuador
    { id: 'y', published: '2026-12-02T15:00:00+00:00' }, // hoy: entra mañana
  ];
  it('YouTube: solo los de ayer, del más antiguo al más nuevo', () => {
    expect(youtubeDue(videos, '2026-12-02').map((v) => v.id)).toEqual(['a', 'b']);
  });
  it('cola: solo lo programado para hoy', () => {
    const q = [{ id: '1', publishAt: '2026-12-09' }, { id: '2', publishAt: '2026-12-16' }];
    expect(queueDue(q, '2026-12-09').map((i) => i.id)).toEqual(['1']);
  });
});

describe('texto para videos de YouTube', () => {
  it('quita #shorts del título', () => {
    expect(youtubeCommentary({ title: 'Passkeys #shorts', isShort: true })).toMatch(/^Nuevo short en mi canal de YouTube: Passkeys\n/);
  });
});

describe('little text de LinkedIn', () => {
  it('escapa reservados y convierte hashtags', () => {
    expect(toLittleText('Gemini (antes NotebookLM) #Manabí')).toBe('Gemini \\(antes NotebookLM\\) {hashtag|\\#|Manabí}');
    expect(toLittleText('a_b @c')).toBe('a\\_b \\@c');
  });
});

describe('entradas con enlace', () => {
  it('youtubeId reconoce watch, shorts y youtu.be', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=W8HJ_QrxU0I')).toBe('W8HJ_QrxU0I');
    expect(youtubeId('https://www.youtube.com/shorts/mJNRqP8SEoE')).toBe('mJNRqP8SEoE');
    expect(youtubeId('https://youtu.be/Bxo4Vg8SQes')).toBe('Bxo4Vg8SQes');
    expect(youtubeId('https://example.com/x')).toBeNull();
  });
  it('valida link: https, con title, sin video a la vez y con thumb si no es YouTube', () => {
    const base = { id: 'a', publishAt: '2026-12-03', text: 'hola' };
    expect(validateQueueItem({ ...base, link: 'https://www.youtube.com/watch?v=W8HJ_QrxU0I', title: 't' })).toEqual([]);
    expect(validateQueueItem({ ...base, link: 'https://example.com/x', title: 't' })).toContain('un link que no es de YouTube necesita thumb');
    expect(validateQueueItem({ ...base, link: 'https://youtu.be/Bxo4Vg8SQes', video: 'https://x/v.mp4', title: 't' })).toContain('usa video o link, no ambos');
  });
});

describe('cola real', () => {
  const queue = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../automation/linkedin-queue.json'), 'utf8'));
  it('cada entrada es válida y con id único', () => {
    expect(new Set(queue.map((i) => i.id)).size).toBe(queue.length);
    for (const item of queue) expect(validateQueueItem(item), item.id).toEqual([]);
  });
  it('sin em-dash ni en-dash en los textos', () => {
    expect(JSON.stringify(queue)).not.toMatch(/[—–]/);
  });
});
