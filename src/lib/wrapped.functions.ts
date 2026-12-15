import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { giftSchema } from './wrapped';
const credentials = z.object({ id: z.uuid(), token: z.uuid() });
async function hashToken(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
export const createDraft = createServerFn({ method: 'POST' }).handler(async () => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const token = crypto.randomUUID();
  const { data, error } = await supabaseAdmin.from('wrapped_gifts').insert({ edit_hash: await hashToken(token) }).select('id').single();
  if (error || !data) throw new Error('No pudimos preparar tu regalo. Inténtalo otra vez.');
  return { id: data.id, token };
});
export const prepareUpload = createServerFn({ method: 'POST' }).inputValidator(credentials.extend({ extension: z.enum(['jpg', 'jpeg', 'png', 'webp', 'mp3', 'm4a', 'webm', 'ogg', 'wav']) })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: gift } = await supabaseAdmin.from('wrapped_gifts').select('id').eq('id', data.id).eq('edit_hash', await hashToken(data.token)).eq('published', false).maybeSingle();
  if (!gift) throw new Error('No se pudo verificar tu borrador.');
  const path = `${data.id}/${crypto.randomUUID()}.${data.extension}`;
  const { data: upload, error } = await supabaseAdmin.storage.from('wrapped-media').createSignedUploadUrl(path);
  if (error || !upload) throw new Error('No pudimos preparar el archivo.');
  return { path, signedUrl: upload.signedUrl };
});
export const publishGift = createServerFn({ method: 'POST' }).inputValidator(credentials.extend({ content: giftSchema })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const paths = [data.content.cover, data.content.song, data.content.voice, ...data.content.photos.map(p => p.url)].filter(Boolean);
  if (paths.some(p => !p.startsWith(`${data.id}/`) || p.includes('..'))) throw new Error('Vuelve a subir los archivos de tu regalo.');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').update({ content: data.content, published: true }).eq('id', data.id).eq('edit_hash', await hashToken(data.token)).eq('published', false).select('id').maybeSingle();
  if (error || !row) throw new Error('No pudimos publicar el regalo. Revisa tu conexión.');
  return row.id;
});
export const readGift = createServerFn({ method: 'GET' }).inputValidator(z.object({ id: z.uuid() })).handler(async ({ data }) => {
  // The unguessable UUID is the recipient capability. No list or draft access is exposed.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('wrapped_gifts').select('content').eq('id', data.id).eq('published', true).maybeSingle();
  if (error) throw new Error('No pudimos abrir el regalo. Inténtalo de nuevo.');
  if (!row) return null;
  const gift = giftSchema.parse(row.content);
  const resolve = async (path: string) => {
    if (!path) return '';
    if (!path.startsWith(`${data.id}/`) || path.includes('..')) throw new Error('Archivo no válido');
    const { data: signed, error: signError } = await supabaseAdmin.storage.from('wrapped-media').createSignedUrl(path, 86400);
    if (signError || !signed) throw new Error('No pudimos abrir un archivo del regalo.');
    return signed.signedUrl;
  };
  const [cover, song, voice, photos] = await Promise.all([resolve(gift.cover), resolve(gift.song), resolve(gift.voice), Promise.all(gift.photos.map(async p => ({ ...p, url: await resolve(p.url) })))]);
  return { ...gift, cover, song, voice, photos };
});
