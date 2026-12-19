import memory from '@/assets/memory.asset.json';
import { z } from 'zod';
const media = z.string().max(500).refine(v => !v || /^\/__l5e\/assets-v1\//.test(v) || /^blob:/.test(v) || /^https:\/\/\S+$/.test(v) || /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(v), 'Archivo no válido');
const count = z.number().int().min(0).max(999999999);
/** One of the songs of "Canciones que me recuerdan a ti". `linked` marks a pasted link instead of a stored file. */
const songPick = z.object({ url: media, linked: z.boolean().default(false), title: z.string().max(120), artist: z.string().max(120), cover: media, start: z.number().min(0).max(36000), note: z.string().max(140) });
export type SongPick = z.infer<typeof songPick>;
/** How many songs the couple can choose from. */
export const maxSongs = 6;
export const emptySong: SongPick = { url: '', linked: false, title: '', artist: '', cover: '', start: 0, note: '' };
export const giftSchema = z.object({
  recipient: z.string().trim().min(1, 'Escribe para quién es').max(80),
  sender: z.string().trim().min(1, 'Escribe tu nombre').max(80),
  title: z.string().trim().min(1, 'Escribe el título de su historia').max(160),
  caption: z.string().max(180), startDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  days: z.number().int().min(0).max(999999), kisses: count, loves: count, quieros: count.default(0),
  fact: z.string().max(250),
  moments: z.array(z.object({ title: z.string().max(180), date: z.string().max(80) })).max(5),
  cover: media, photos: z.array(z.object({ url: media, caption: z.string().max(180) })), songs: z.array(songPick).max(maxSongs).default([]),
  song: media, voice: media, video: media.default(''), songStart: z.number().min(0).max(36000), letter: z.string().min(1, 'Escribe tu carta').max(15000),
});
/** Work in progress: same shape, but names, title and letter may still be empty. */
export const draftSchema = giftSchema.extend({ recipient: z.string().max(80), sender: z.string().max(80), title: z.string().max(160), letter: z.string().max(15000) });
export type Gift = z.infer<typeof giftSchema>;
const letter = 'Hay tantas cosas que me gustan de ti que no sé por dónde empezar. Tu risa, tu forma de mirar el mundo y cómo haces que cualquier día sencillo se convierta en mi favorito.\n\nGracias por cada abrazo, cada aventura y cada momento que guardamos en nuestra pequeña historia. Si pudiera volver al principio, te elegiría otra vez.\n\nPor todo lo que fuimos, lo que somos y lo que nos queda por vivir. Siempre contigo.';
export const demoGift: Gift = {
  recipient: 'Sofía', sender: 'Mateo', title: 'Mi 2026 contigo', caption: 'Mi lugar favorito siempre será contigo.', startDate: '2024-02-14', days: 1034, kisses: 2480, loves: 365, quieros: 420,
  fact: 'Y aún me emociono cada vez que te veo.',
  moments: [{ title: 'El día que todo empezó', date: '14 de febrero' }, { title: 'Nuestro primer viaje', date: 'Abril' }, { title: 'Bailar sin saber bailar', date: 'Junio' }, { title: 'Ese atardecer contigo', date: 'Septiembre' }, { title: 'Todos los días a tu lado', date: 'Siempre' }],
  cover: memory.url, photos: [{ url: memory.url, caption: 'Ese atardecer contigo' }, { url: memory.url, caption: 'Mi lugar favorito' }, { url: memory.url, caption: 'Siempre de tu mano' }], song: '', voice: '', video: '', songStart: 0, songs: [],
  letter,
};
/** Starting point the editor opens with. Every value is replaced from the editor for each new order. */
export const templateGift: Gift = {
  recipient: 'Sendy Marbella Guzman Lagos', sender: 'Angelo Oliva', title: 'Mi 2026 contigo', caption: 'Mi lugar favorito siempre será contigo.', startDate: '', days: 131, kisses: 850, loves: 550, quieros: 550,
  fact: 'Y aún me emociono cada vez que te veo.',
  moments: [{ title: 'La primera vez que te vi', date: '17 de Agosto' }, { title: 'Cuando te conoci', date: '19 de Agosto' }, { title: 'Nuestro primer abrazo', date: '20 de Agosto' }, { title: 'Nuestro primer beso', date: '30 de octubre' }, { title: 'Nuestro primer te amo', date: '17 de noviembre' }],
  cover: '', photos: [], songs: [], song: '', voice: '', video: '', songStart: 0, letter,
};
export function daysTogether(date: string, today = new Date()) {
  const start = new Date(`${date}T00:00:00Z`).getTime();
  return Number.isFinite(start) ? Math.max(0, Math.floor((Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) - start) / 86400000)) : 0;
}
export function musicStart(requested: number, duration: number) { return Math.max(0, Math.min(requested, Number.isFinite(duration) ? Math.max(0, duration - 0.1) : requested)); }
/** Background song level: silent when muted or while the video plays, 15% under the voice note. */
export function musicVolume(muted: boolean, voicePlaying: boolean, videoPlaying = false) { return muted || videoPlaying ? 0 : voicePlaying ? 0.15 : 0.65; }
/** Player address for a pasted YouTube or Vimeo link; null for uploaded files and direct video links. */
export function videoEmbed(url: string) {
  const youtube = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1&playsinline=1&rel=0`;
  const vimeo = url.match(/^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`;
  return null;
}
/** Order of the story: the envelope, the three-strand cord, the songs to choose from, then the rest. */
export const slides = [{ key: 'envelope', name: 'El sobre' }, { key: 'cord', name: 'Cordón de tres dobleces' }, { key: 'songs', name: 'Canciones que me recuerdan a ti' }, { key: 'cover', name: 'Nuestra portada' }, { key: 'time', name: 'Tiempo juntos' }, { key: 'numbers', name: 'En cifras' }, { key: 'moments', name: 'Nuestros momentos' }, { key: 'album', name: 'Nuestro álbum' }, { key: 'letter', name: 'Mi carta' }] as const;
export const slideNames = slides.map(s => s.name);
/** Songs that have something to show: a name or an audio. */
export const shownSongs = (gift: Pick<Gift, 'songs'>) => gift.songs.filter(s => s.title.trim() || s.url);
/** Screens of one gift, in order. The songs screen appears only when the gift has songs. */
export const storySlides = (gift: Pick<Gift, 'songs'>) => slides.filter(s => s.key !== 'songs' || shownSongs(gift).length > 0);
export const pageHead = (title: string, description: string) => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] });
