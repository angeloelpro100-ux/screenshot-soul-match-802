import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { draftSchema, giftSchema, type Gift } from './wrapped';
const credentials = z.object({ id: z.uuid(), token: z.uuid() });
async function hashToken(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
const isLink = (value: string) => /^https:\/\//.test(value);
/** Stored files of a gift; a pasted video link is not a stored file. */
function filePaths(gift: Pick<Gift, 'cover' | 'song' | 'voice' | 'video' | 'photos' | 'songs'>) {
  return [gift.cover, gift.song, gift.voice, gift.video, ...gift.photos.map(p => p.url), ...gift.songs.flatMap(s => [s.url, s.cover])].filter(p => p && !isLink(p));
}
const owned = (id: string, path: string) => path.startsWith(`${id}/`) && !path.includes('..');
export const createDraft = createServerFn({ method: 'POST' }).handler(async () => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const token = crypto.randomUUID();
  const { data, error } = await supabaseAdmin.from('wrapped_gifts').insert({ edit_hash: await hashToken(token) }).select('id').single();
  if (error || !data) throw new Error('No pudimos preparar tu regalo. Inténtalo otra vez.');
  return { id: data.id, token };
});
export const prepareUpload = createServerFn({ method: 'POST' }).inputValidator(credentials.extend({ extension: z.enum(['jpg', 'jpeg', 'png', 'webp', 'mp3', 'm4a', 'webm', 'ogg', 'wav', 'mp4', 'mov']) })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: gift } = await supabaseAdmin.from('wrapped_gifts').select('id').eq('id', data.id).eq('edit_hash', await hashToken(data.token)).maybeSingle();
  if (!gift) throw new Error('No se pudo verificar tu borrador.');
  const path = `${data.id}/${crypto.randomUUID()}.${data.extension}`;
  const { data: upload, error } = await supabaseAdmin.storage.from('wrapped-media').createSignedUploadUrl(path);
  if (error || !upload) throw new Error('No pudimos preparar el archivo.');
  return { path, signedUrl: upload.signedUrl };
});
/** Autosave: keeps the editor's work in progress without changing what the recipient sees. */
export const saveDraft = createServerFn({ method: 'POST' }).inputValidator(credentials.extend({ content: draftSchema })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  if (filePaths(data.content).some(p => !owned(data.id, p))) throw new Error('Vuelve a subir los archivos de tu regalo.');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').update({ draft: data.content }).eq('id', data.id).eq('edit_hash', await hashToken(data.token)).select('id').maybeSingle();
  if (error || !row) throw new Error('No pudimos guardar tus cambios.');
  return true;
});
/** Reopens the editor's saved work. Only the edit token gives access. */
export const loadDraft = createServerFn({ method: 'POST' }).inputValidator(credentials).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').select('draft, content, published').eq('id', data.id).eq('edit_hash', await hashToken(data.token)).maybeSingle();
  if (error) throw new Error('No pudimos recuperar tu regalo guardado.');
  if (!row) return null;
  const parsed = draftSchema.safeParse(row.draft ?? (row.published ? row.content : null));
  const gift = parsed.success ? parsed.data : null;
  const urls: Record<string, string> = {};
  const paths = gift ? filePaths(gift).filter(p => owned(data.id, p)) : [];
  if (paths.length) {
    // Albums have no size limit, so addresses are requested in groups.
    for (let i = 0; i < paths.length; i += 200) {
      const { data: signed, error: signError } = await supabaseAdmin.storage.from('wrapped-media').createSignedUrls(paths.slice(i, i + 200), 86400);
      if (signError) throw new Error('No pudimos recuperar los archivos de tu regalo.');
      for (const item of signed ?? []) if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
    }
  }
  return { gift, published: row.published, urls };
});
/** Publishes the gift, or updates an already shared link with the latest changes. */
export const publishGift = createServerFn({ method: 'POST' }).inputValidator(credentials.extend({ content: giftSchema })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  if (filePaths(data.content).some(p => !owned(data.id, p))) throw new Error('Vuelve a subir los archivos de tu regalo.');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').update({ content: data.content, draft: data.content, published: true }).eq('id', data.id).eq('edit_hash', await hashToken(data.token)).select('id').maybeSingle();
  if (error || !row) throw new Error('No pudimos publicar el regalo. Revisa tu conexión.');
  return row.id;
});
/** Signs every stored file of a gift so the browser can open it; the gift UUID is the key. */
async function signedGift(id: string, content: unknown) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const gift = giftSchema.parse(content);
  const paths = [...new Set(filePaths(gift))];
  if (paths.some(p => !owned(id, p))) throw new Error('Archivo no válido');
  // Albums have no size limit, so addresses are requested in groups instead of one request per photo.
  const urls = new Map<string, string>();
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed, error: signError } = await supabaseAdmin.storage.from('wrapped-media').createSignedUrls(paths.slice(i, i + 200), 86400);
    if (signError || !signed) throw new Error('No pudimos abrir un archivo del regalo.');
    for (const item of signed) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  const resolve = (path: string) => {
    if (!path || isLink(path)) return path;
    const url = urls.get(path); if (!url) throw new Error('No pudimos abrir un archivo del regalo.');
    return url;
  };
  return { ...gift, cover: resolve(gift.cover), song: resolve(gift.song), voice: resolve(gift.voice), video: resolve(gift.video), photos: gift.photos.map(p => ({ ...p, url: resolve(p.url) })), songs: gift.songs.map(s => ({ ...s, linked: isLink(s.url), url: resolve(s.url), cover: resolve(s.cover) })) };
}
export const readGift = createServerFn({ method: 'GET' }).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data }) => {
  // The unguessable UUID is the recipient capability. No list or draft access is exposed.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').select('content').eq('id', data.id).eq('published', true).maybeSingle();
  if (error) throw new Error('No pudimos abrir el regalo. Inténtalo de nuevo.');
  if (!row) return null;
  return signedGift(data.id, row.content);
});
/** The gift the home page opens: the most recently published one. No session involved. */
export const readHomeGift = createServerFn({ method: 'GET' }).handler(async () => {
  // The home page must never fail: with no database or no published gift it renders its own fallback.
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').select('id, content').eq('published', true).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error || !row) return null;
    return await signedGift(row.id, row.content);
  } catch (e) { console.error(e); return null; }
});
