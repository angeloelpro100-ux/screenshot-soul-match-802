import memory from '@/assets/memory.asset.json';
import { z } from 'zod';
const media = z.string().max(500).refine(v => !v || /^\/__l5e\/assets-v1\//.test(v) || /^blob:/.test(v) || /^https:\/\//.test(v) || /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(v), 'Archivo no válido');
export const giftSchema = z.object({
  recipient: z.string().trim().min(1, 'Escribe para quién es').max(80),
  sender: z.string().trim().min(1, 'Escribe tu nombre').max(80),
  title: z.string().trim().min(1).max(160),
  caption: z.string().max(180), startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(0).max(999999), kisses: z.number().int().min(0).max(999999999), loves: z.number().int().min(0).max(999999999),
  fact: z.string().max(250),
  moments: z.array(z.object({ title: z.string().max(180), date: z.string().max(80) })).max(5),
  cover: media, photos: z.array(z.object({ url: media, caption: z.string().max(180) })).max(30),
  song: media, voice: media, songStart: z.number().min(0).max(36000), letter: z.string().min(1).max(15000),
});
export type Gift = z.infer<typeof giftSchema>;
export const demoGift: Gift = {
  recipient: 'Sofía', sender: 'Mateo', title: 'Mi 2026 contigo', caption: 'Mi lugar favorito siempre será contigo.', startDate: '2024-02-14', days: 1034, kisses: 2480, loves: 365,
  fact: 'Y aún me emociono cada vez que te veo.',
  moments: [{ title: 'El día que todo empezó', date: '14 de febrero' }, { title: 'Nuestro primer viaje', date: 'Abril' }, { title: 'Bailar sin saber bailar', date: 'Junio' }, { title: 'Ese atardecer contigo', date: 'Septiembre' }, { title: 'Todos los días a tu lado', date: 'Siempre' }],
  cover: memory.url, photos: [{ url: memory.url, caption: 'Ese atardecer contigo' }, { url: memory.url, caption: 'Mi lugar favorito' }, { url: memory.url, caption: 'Siempre de tu mano' }], song: '', voice: '', songStart: 0,
  letter: 'Hay tantas cosas que me gustan de ti que no sé por dónde empezar. Tu risa, tu forma de mirar el mundo y cómo haces que cualquier día sencillo se convierta en mi favorito.\n\nGracias por cada abrazo, cada aventura y cada momento que guardamos en nuestra pequeña historia. Si pudiera volver al principio, te elegiría otra vez.\n\nPor todo lo que fuimos, lo que somos y lo que nos queda por vivir. Siempre contigo.',
};
export function daysTogether(date: string, today = new Date()) {
  const start = new Date(`${date}T00:00:00Z`).getTime();
  return Number.isFinite(start) ? Math.max(0, Math.floor((Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - start) / 86400000)) : 0;
}
export function musicStart(requested: number, duration: number) { return Math.max(0, Math.min(requested, Number.isFinite(duration) ? Math.max(0, duration - 0.1) : requested)); }
export function musicVolume(muted: boolean, voicePlaying: boolean) { return muted ? 0 : voicePlaying ? 0.12 : 0.65; }
export const slideNames = ['El sobre', 'Nuestra portada', 'Tiempo juntos', 'En cifras', 'Nuestros momentos', 'Nuestro álbum', 'Mi carta'];
export const pageHead = (title: string, description: string) => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] });
