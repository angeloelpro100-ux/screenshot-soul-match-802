import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Heart, ImagePlus, Music2, Mic, Square, Trash2, Eye, Copy, ExternalLink, Sparkles, Users, Image, Hash, PenLine, Gift as GiftIcon, Upload, LockKeyhole, Film, CloudUpload, RefreshCw, Download } from 'lucide-react';
import { Brand, Envelope, Lilies } from '@/components/brand';
import { Experience } from '@/components/experience';
import { templateGift, daysTogether, draftSchema, emptySong, giftSchema, maxSongs, pageHead, shownSongs, type Gift, type SongPick } from '@/lib/wrapped';
import { createDraft, loadDraft, prepareUpload, publishGift, saveDraft } from '@/lib/wrapped.functions';
import { supabase } from '@/integrations/supabase/client';
import { saveLocalDraft, loadLocalDraft, blobToDataUrl } from '@/lib/draft-store';
const steps = [{ name: 'Ustedes', icon: Users }, { name: 'Sus recuerdos', icon: Image }, { name: 'En cifras', icon: Hash }, { name: 'La música', icon: Music2 }, { name: 'Tu carta', icon: PenLine }, { name: 'Listo para regalar', icon: GiftIcon }];
export const Route = createFileRoute('/crear')({ head: () => pageHead('Crea su historia · Nuestro Wrapped', 'Personaliza un regalo con sus recuerdos, música y una carta escrita por ti.'), component: Creator });
const storageKey = 'nuestro-wrapped-borrador';
type Target = 'cover' | 'photos' | 'song' | 'voice' | 'video';
const whole = (value: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));
const isLink = (value: string) => /^https:\/\/\S+$/.test(value);
function Creator() {
  const [step, setStep] = useState(0); const [gift, setGift] = useState<Gift>(templateGift);
  const [previews, setPreviews] = useState<Record<string, string>>({}); const [preview, setPreview] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [link, setLink] = useState(''); const [copied, setCopied] = useState(false); const [recording, setRecording] = useState(false);
  const [ready, setReady] = useState(false); const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle'); const [videoLink, setVideoLink] = useState(''); const [songLinks, setSongLinks] = useState<Record<number, string>>({}); const [pending, setPending] = useState(false);
  const draft = useRef<Promise<{ id: string; token: string }> | null>(null); const recorder = useRef<MediaRecorder | null>(null); const stream = useRef<MediaStream | null>(null); const urls = useRef<string[]>([]);
  const localFiles = useRef<Record<string, Blob>>({});
  const dirty = useRef(false); const queue = useRef<Promise<unknown>>(Promise.resolve());
  const create = useMutation({ mutationFn: useServerFn(createDraft) }); const sign = useMutation({ mutationFn: useServerFn(prepareUpload) }); const publish = useMutation({ mutationFn: useServerFn(publishGift) });
  const load = useServerFn(loadDraft); const save = useServerFn(saveDraft);
  useEffect(() => () => { recorder.current?.stop(); stream.current?.getTracks().forEach(t => t.stop()); urls.current.forEach(u => URL.revokeObjectURL(u)); }, []);
  // Reopens the work saved on this device, so photos, audio and texts survive a reload.
  useEffect(() => {
    let live = true;
    // Falls back to the local IndexedDB copy when the server draft is unreachable.
    async function restoreLocal() {
      const local = await loadLocalDraft(); if (!local || !local.gift) return;
      const parsed = draftSchema.safeParse(local.gift); if (!parsed.success) return;
      for (const [path, blob] of Object.entries(local.files)) {
        localFiles.current[path] = blob;
        const url = URL.createObjectURL(blob); urls.current.push(url);
        setPreviews(p => ({ ...p, [path]: url }));
      }
      setGift(parsed.data); setVideoLink(isLink(parsed.data.video) ? parsed.data.video : ''); setSaved('saved');
    }
    (async () => {
      try {
        const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) || 'null');
        if (!stored || typeof stored !== 'object' || !('id' in stored) || !('token' in stored) || typeof stored.id !== 'string' || typeof stored.token !== 'string') { await restoreLocal(); return; }
        const credentials = { id: stored.id, token: stored.token };
        const found = await load({ data: credentials }); if (!live) return;
        if (!found) { window.localStorage.removeItem(storageKey); await restoreLocal(); return; }
        draft.current = Promise.resolve(credentials);
        if (found.gift) { setGift(found.gift); setPreviews(found.urls); setSongLinks({}); setVideoLink(isLink(found.gift.video) ? found.gift.video : ''); }
        if (found.published) setLink(`${window.location.origin}/ver/${credentials.id}`);
      } catch { if (live) { try { await restoreLocal(); } catch { setError('No pudimos recuperar tu regalo guardado. Revisa tu conexión y recarga la página.'); } } }
      finally { if (live) setReady(true); }
    })();
    return () => { live = false; };
  }, [load]);
  // Autosave: every change is kept a moment after the last keystroke.
  useEffect(() => {
    if (!ready || !dirty.current) return;
    const timer = window.setTimeout(() => {
      const parsed = draftSchema.safeParse(gift); if (!parsed.success) { setSaved('failed'); return; }
      dirty.current = false; setSaved('saving');
      queue.current = queue.current.then(async () => { await saveLocalDraft(parsed.data, localFiles.current); const credentials = await getDraft(); await save({ data: { ...credentials, content: parsed.data } }); setSaved('saved'); }).catch(() => { dirty.current = true; setSaved('failed'); });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [gift, ready]);
  const change = (update: (g: Gift) => Gift) => { dirty.current = true; setPending(true); setGift(update); };
  const set = <K extends keyof Gift>(key: K, value: Gift[K]) => change(g => ({ ...g, [key]: value }));
  // The editor always offers every song slot; empty ones are not shown in the gift.
  const setSong = (index: number, patch: Partial<SongPick>) => change(g => ({ ...g, songs: Array.from({ length: maxSongs }, (_, j) => { const current = g.songs[j] ?? emptySong; return j === index ? { ...current, ...patch } : current; }) }));
  const getDraft = () => { if (!draft.current) draft.current = create.mutateAsync({}).then(c => { window.localStorage.setItem(storageKey, JSON.stringify(c)); return c; }).catch(e => { draft.current = null; throw e; }); return draft.current; };
  async function upload(file: File): Promise<string> {
    const isVideo = file.type.startsWith('video/'); if (file.size > (isVideo ? 100 : 30) * 1024 * 1024) throw new Error(isVideo ? 'El video debe pesar menos de 100 MB. Si es más largo, pega su enlace.' : 'Cada archivo debe pesar menos de 30 MB.');
    const mimeExt: Record<string, 'jpg' | 'png' | 'webp' | 'mp3' | 'm4a' | 'webm' | 'ogg' | 'wav' | 'mp4' | 'mov'> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'video/webm': 'webm', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav' };
    const extension = mimeExt[file.type.split(';')[0] || '']; if (!extension) throw new Error('Usa fotos JPG, PNG o WebP, audio MP3, M4A, WAV, OGG o WebM y video MP4, MOV o WebM.');
    const credentials = await getDraft(); const signed = await sign.mutateAsync({ data: { ...credentials, extension } });
    const token = new URL(signed.signedUrl).searchParams.get('token'); if (!token) throw new Error('No pudimos preparar la subida.');
    const { error: uploadError } = await supabase.storage.from('wrapped-media').uploadToSignedUrl(signed.path, token, file, { contentType: file.type });
    if (uploadError) throw new Error('No pudimos subir el archivo. Revisa tu conexión y vuelve a intentarlo.');
    localFiles.current[signed.path] = file;
    const url = URL.createObjectURL(file); urls.current.push(url); setPreviews(p => ({ ...p, [signed.path]: url })); return signed.path;
  }
  async function addFiles(files: FileList | null, target: Target) {
    if (!files?.length) return; setBusy(true); setError('');
    try { const list = Array.from(files);
      for (const file of list) { const path = await upload(file); if (target === 'photos') change(g => ({ ...g, photos: [...g.photos, { url: path, caption: '' }] })); else { set(target, path); if (target === 'video') setVideoLink(''); } }
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos guardar el archivo.'); } finally { setBusy(false); }
  }
  async function addSongFile(files: FileList | null, index: number, field: 'url' | 'cover') {
    const file = files?.[0]; if (!file) return; setBusy(true); setError('');
    try {
      if (!file.type.startsWith(field === 'cover' ? 'image/' : 'audio/')) throw new Error(field === 'cover' ? 'La portada debe ser una foto JPG, PNG o WebP.' : 'Sube un archivo de audio: MP3, M4A, WAV u OGG.');
      const path = await upload(file); setSong(index, field === 'cover' ? { cover: path } : { url: path }); if (field === 'url') setSongLinks(l => ({ ...l, [index]: '' }));
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos guardar el archivo.'); } finally { setBusy(false); }
  }
  async function record() {
    if (recording) { recorder.current?.stop(); setRecording(false); return; }
    setError(''); try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Este navegador no permite grabar. Puedes subir una nota de voz.');
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t));
      const current = new MediaRecorder(stream.current, type ? { mimeType: type } : {}); recorder.current = current; const chunks: Blob[] = [];
      current.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      current.onstop = () => { stream.current?.getTracks().forEach(t => t.stop()); setRecording(false); const file = new File(chunks, 'mi-nota-de-voz', { type: current.mimeType || 'audio/webm' }); setBusy(true); upload(file).then(path => set('voice', path)).catch(e => setError(e instanceof Error ? e.message : 'No pudimos guardar la grabación.')).finally(() => setBusy(false)); };
      current.start(); setRecording(true);
    } catch (e) { stream.current?.getTracks().forEach(t => t.stop()); setError(e instanceof Error ? e.message : 'Permite el acceso al micrófono o sube un archivo de voz.'); }
  }
  function startNew() { if (!window.confirm('Se abrirá un regalo nuevo con la plantilla inicial. El regalo actual sigue disponible en su enlace si ya lo publicaste.')) return; window.localStorage.removeItem(storageKey); draft.current = null; dirty.current = false; queue.current = Promise.resolve(); setGift(templateGift); setPreviews({}); setVideoLink(''); setSongLinks({}); setLink(''); setCopied(false); setPending(false); setSaved('idle'); setError(''); setStep(0); }
  function next() { if (step === 0 && (!gift.recipient.trim() || !gift.sender.trim())) { setError('Añade sus dos nombres para continuar.'); return; } setError(''); setStep(s => Math.min(5, s + 1)); }
  /** Downloads a portable copy: texts plus every photo/audio/video as data URLs in one JSON file. */
  async function exportJson() {
    setError('');
    try {
      const files: Record<string, string> = {};
      for (const [path, blob] of Object.entries(localFiles.current)) files[path] = await blobToDataUrl(blob);
      const payload = JSON.stringify({ gift, files });
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'nuestro-wrapped-copia.json'; a.click();
      URL.revokeObjectURL(url);
    } catch { setError('No pudimos exportar la copia. Inténtalo otra vez.'); }
  }
  /** Restores an exported copy: texts, media and their previews, also saved locally. */
  async function importJson(file: File) {
    setBusy(true); setError('');
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !('gift' in data)) throw new Error('formato');
      const parsed = giftSchema.safeParse((data as { gift: unknown }).gift);
      if (!parsed.success) throw new Error('formato');
      const filesIn = 'files' in data && typeof data.files === 'object' && data.files ? data.files as Record<string, string> : {};
      for (const [path, dataUrl] of Object.entries(filesIn)) {
        const blob = await (await fetch(dataUrl)).blob();
        localFiles.current[path] = blob;
        const url = URL.createObjectURL(blob); urls.current.push(url);
        setPreviews(p => ({ ...p, [path]: url }));
      }
      await saveLocalDraft(parsed.data, localFiles.current);
      dirty.current = false; setPending(false);
      setGift(parsed.data); setVideoLink(isLink(parsed.data.video) ? parsed.data.video : ''); setSongLinks({});
      setSaved('saved'); setStep(0);
    } catch { setError('No pudimos importar la copia. Verifica que sea el archivo JSON que exportaste.'); }
    finally { setBusy(false); }
  }
  async function publishNow() { setError(''); const parsed = giftSchema.safeParse(gift); if (!parsed.success) { setError(parsed.error.issues[0]?.message || 'Revisa los campos de tu regalo.'); return; } try { const credentials = await getDraft(); await queue.current; const id = await publish.mutateAsync({ data: { ...credentials, content: parsed.data } }); dirty.current = false; setPending(false); setSaved('saved'); setCopied(false); setLink(`${window.location.origin}/ver/${id}`); } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos publicar tu regalo.'); } }
  const resolve = (path: string) => previews[path] || path;
  const previewGift = { ...gift, recipient: gift.recipient || 'Tu persona favorita', sender: gift.sender || 'Tu nombre', cover: resolve(gift.cover), song: resolve(gift.song), voice: resolve(gift.voice), video: resolve(gift.video), photos: gift.photos.map(p => ({ ...p, url: resolve(p.url) })), songs: gift.songs.map(s => ({ ...s, linked: isLink(s.url), url: resolve(s.url), cover: resolve(s.cover) })) };
  const songSlots = Array.from({ length: maxSongs }, (_, i) => gift.songs[i] ?? emptySong); const songCount = shownSongs(gift).length;
  const fileInput = (target: Target, label: string, icon: typeof ImagePlus) => { const Icon = icon; return <label className="upload-zone"><Icon size={25} strokeWidth={1.4}/><strong>{label}</strong><span>{target === 'photos' ? 'Todas las fotos que quieras · JPG, PNG, WebP' : target === 'cover' ? 'JPG, PNG o WebP · Máximo 30 MB' : target === 'video' ? 'MP4, MOV o WebM · Máximo 100 MB' : 'MP3, M4A, WAV, OGG o WebM · Máximo 30 MB'}</span><input type="file" aria-label={label} accept={target === 'cover' || target === 'photos' ? 'image/jpeg,image/png,image/webp' : target === 'video' ? 'video/mp4,video/quicktime,video/webm' : 'audio/*'} multiple={target === 'photos'} disabled={busy} onChange={e => { void addFiles(e.target.files, target); e.target.value = ''; }}/></label>; };
  return <div className="creator-page"><header className="site-header"><Brand/><Link to="/" className="back-home"><ArrowLeft size={15}/> Volver al inicio</Link><span className="editor-header-note"><Heart size={13}/> Hecho con amor, por ti.</span></header><div className="creator-intro"><span className="eyebrow">HAGAMOS ALGO INOLVIDABLE</span><h1>Su historia empieza <em>contigo.</em></h1><p>Llénalo de ustedes. Nosotros ponemos un poquito de magia.</p></div>
    <main className="editor-layout"><aside className="editor-sidebar"><span className="sidebar-label">TU REGALO, PASO A PASO</span><nav>{steps.map((s, i) => <button key={s.name} className={step === i ? 'active' : ''} onClick={() => { setStep(i); setError(''); }}><span className="step-icon">{i < step ? <Check size={16}/> : <s.icon size={17}/>}</span><span>{s.name}</span><small>0{i + 1}</small></button>)}</nav><div className="sidebar-tip"><Sparkles size={19}/><p>No tiene que ser perfecto.<br/><strong>Solo tiene que ser suyo.</strong></p></div></aside>
    <section className="editor-form"><div className="form-topline"><span>PASO 0{step + 1} DE 06</span><span className="save-state" role="status">{saved === 'saving' ? <><CloudUpload size={12}/> Guardando…</> : saved === 'saved' ? <><Check size={12}/> Cambios guardados</> : saved === 'failed' ? 'Sin guardar: revisa tu conexión' : `${Math.round((step + 1) / 6 * 100)} % de magia`}</span></div><Lilies className="form-lilies"/><div className="form-progress"><span style={{ width: `${(step + 1) / 6 * 100}%` }}/></div>
      {step === 0 && <><h2>Empecemos por <em>ustedes.</em></h2><p className="form-description">Dos nombres. Una historia que merece ser contada.</p><div className="field-pair"><label>¿Para quién es?<input aria-label="Nombre de tu persona favorita" placeholder="Su nombre" maxLength={80} value={gift.recipient} onChange={e => set('recipient', e.target.value)}/></label><label>¿Quién lo regala?<input aria-label="Tu nombre" placeholder="Tu nombre" maxLength={80} value={gift.sender} onChange={e => set('sender', e.target.value)}/></label></div><label>El título de su historia<input value={gift.title} maxLength={160} onChange={e => set('title', e.target.value)}/><small>Un año, una frase o algo que solo ustedes entiendan.</small></label><label>¿Cuándo empezó todo?<input type="date" value={gift.startDate} onChange={e => { const date = e.target.value; change(g => ({ ...g, startDate: date, days: date ? daysTogether(date) : g.days })); }}/><small>Opcional. Si la eliges, calculamos los días juntos; después puedes ajustarlos.</small></label><div className="form-note"><Heart size={17}/><p>No necesitas una ocasión especial para decirle cuánto significa para ti.</p></div></>}
      {step === 1 && <><h2>Recuerdos que <em>abrazan.</em></h2><p className="form-description">Una portada especial y un álbum de sus instantes favoritos.</p>{fileInput('cover', gift.cover ? 'Cambiar foto de portada' : 'Subir foto de portada', ImagePlus)}{gift.cover && <img className="cover-upload-preview" src={resolve(gift.cover)} alt="Tu foto de portada" width={160} height={180}/>}<label>Pie de foto de la portada<input value={gift.caption} maxLength={180} onChange={e => set('caption', e.target.value)}/></label><h3 className="subheading">Su álbum deslizable <span>{gift.photos.length} {gift.photos.length === 1 ? 'foto' : 'fotos'}</span></h3>{fileInput('photos', 'Añadir fotos al álbum', ImagePlus)}<div className="uploaded-photos">{gift.photos.map((p, i) => <div key={p.url}><img src={resolve(p.url)} alt={`Recuerdo ${i + 1}`} width={140} height={140} loading="lazy"/><button aria-label={`Eliminar foto ${i + 1}`} onClick={() => set('photos', gift.photos.filter((_, j) => i !== j))}><Trash2 size={14}/></button><input aria-label={`Pie de foto ${i + 1}`} placeholder="Un recuerdo…" value={p.caption} maxLength={180} onChange={e => set('photos', gift.photos.map((v, j) => i === j ? { ...v, caption: e.target.value } : v))}/></div>)}</div><h3 className="subheading">Sus 5 momentos favoritos</h3>{gift.moments.map((m, i) => <div className="moment-fields" key={i}><span>0{i + 1}</span><input aria-label={`Momento ${i + 1}`} placeholder="¿Qué pasó?" value={m.title} maxLength={180} onChange={e => set('moments', gift.moments.map((v, j) => i === j ? { ...v, title: e.target.value } : v))}/><input aria-label={`Fecha del momento ${i + 1}`} placeholder="Fecha o mes" value={m.date} maxLength={80} onChange={e => set('moments', gift.moments.map((v, j) => i === j ? { ...v, date: e.target.value } : v))}/></div>)}</>}
      {step === 2 && <><h2>Un amor que no cabe <em>en cifras.</em></h2><p className="form-description">Pueden ser exactas o una bonita aproximación. ¡Tú decides!</p><label>Días juntos<input type="number" min={0} max={999999} value={gift.days} onChange={e => set('days', whole(e.target.value, 999999))}/></label><div className="field-trio"><label>Besos compartidos<input type="number" min={0} max={999999999} value={gift.kisses} onChange={e => set('kisses', whole(e.target.value, 999999999))}/></label><label>Veces que dijeron “te amo”<input type="number" min={0} max={999999999} value={gift.loves} onChange={e => set('loves', whole(e.target.value, 999999999))}/></label><label>Veces que dijeron “te quiero”<input type="number" min={0} max={999999999} value={gift.quieros} onChange={e => set('quieros', whole(e.target.value, 999999999))}/></label></div><label>Un dato bonito de ustedes<textarea rows={3} value={gift.fact} maxLength={250} onChange={e => set('fact', e.target.value)}/><small>Aparecerá debajo del contador de días.</small></label><div className="form-note"><Heart size={17}/><p>Lo importante no es cuántos. Es con quién.</p></div></>}
      {step === 3 && <><h2>Esa canción <em>tan suya.</em></h2><p className="form-description">Sonará al entrar al regalo. Sube una canción que puedas compartir.</p>{fileInput('song', gift.song ? 'Cambiar nuestra canción' : 'Subir nuestra canción', Music2)}{gift.song && <div className="audio-upload"><audio controls src={resolve(gift.song)} preload="metadata"/><button aria-label="Eliminar canción" onClick={() => set('song', '')}><Trash2 size={17}/></button></div>}<label>Segundo de inicio<input type="number" min={0} max={36000} value={gift.songStart} onChange={e => set('songStart', whole(e.target.value, 36000))}/><small>Por ejemplo, 45 para empezar en el segundo 45 y saltar la intro.</small></label><h3 className="subheading">Canciones que me recuerdan a ti <span>{songCount} / {maxSongs} canciones</span></h3><p className="form-description">Elige hasta seis. En el regalo, al tocar una empieza a sonar y acompaña el resto de la historia.</p>{songSlots.map((s, i) => { const stored = Boolean(s.url) && !isLink(s.url); const typed = songLinks[i] ?? (isLink(s.url) ? s.url : ''); return <fieldset className="song-editor" key={i}><legend>Canción 0{i + 1}</legend><div className="field-pair"><label>Nombre de la canción<input aria-label={`Nombre de la canción ${i + 1}`} placeholder="Su canción" maxLength={120} value={s.title} onChange={e => setSong(i, { title: e.target.value })}/></label><label>Grupo o artista<input aria-label={`Artista de la canción ${i + 1}`} placeholder="Quién la canta" maxLength={120} value={s.artist} onChange={e => setSong(i, { artist: e.target.value })}/></label></div>{stored ? <div className="audio-upload"><audio controls src={resolve(s.url)} preload="none"/><button aria-label={`Quitar audio de la canción ${i + 1}`} onClick={() => setSong(i, { url: '' })}><Trash2 size={17}/></button></div> : <label>Enlace del audio<input type="url" inputMode="url" aria-label={`Enlace del audio de la canción ${i + 1}`} placeholder="https://…/cancion.mp3" maxLength={500} value={typed} onChange={e => { const value = e.target.value.trim(); setSongLinks(l => ({ ...l, [i]: value })); if (!value || isLink(value)) setSong(i, { url: value }); }}/><small>{typed && !isLink(typed) ? 'El enlace debe empezar con https://' : 'Enlace directo a un archivo de audio. Los enlaces de YouTube o Spotify no pueden sonar de fondo: para esas canciones, sube el archivo.'}</small></label>}<div className="song-editor-files"><label className="mini-upload"><Music2 size={15}/>{stored ? 'Cambiar audio' : 'Subir audio'}<input type="file" accept="audio/*" aria-label={`Subir audio de la canción ${i + 1}`} disabled={busy} onChange={e => { void addSongFile(e.target.files, i, 'url'); e.target.value = ''; }}/></label><label className="mini-upload">{s.cover ? <img src={resolve(s.cover)} alt="" width={26} height={26}/> : <ImagePlus size={15}/>}{s.cover ? 'Cambiar portada' : 'Portada (opcional)'}<input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`Subir portada de la canción ${i + 1}`} disabled={busy} onChange={e => { void addSongFile(e.target.files, i, 'cover'); e.target.value = ''; }}/></label>{s.cover && <button className="song-editor-remove" aria-label={`Quitar portada de la canción ${i + 1}`} onClick={() => setSong(i, { cover: '' })}><Trash2 size={14}/></button>}</div><div className="field-pair"><label>Segundo de inicio<input type="number" min={0} max={36000} aria-label={`Segundo de inicio de la canción ${i + 1}`} value={s.start} onChange={e => setSong(i, { start: whole(e.target.value, 36000) })}/></label><label>Nota corta<input aria-label={`Nota de la canción ${i + 1}`} placeholder="Por qué me recuerda a ti" maxLength={140} value={s.note} onChange={e => setSong(i, { note: e.target.value })}/></label></div></fieldset>; })}<div className="form-note"><Music2 size={18}/><p>La música es opcional. Tu regalo también puede decirlo todo en silencio.</p></div></>}
      {step === 4 && <><h2>Lo que te dice <em>el corazón.</em></h2><p className="form-description">Hay palabras que se merecen su propia carta.</p><label>Tu carta para {gift.recipient || 'su persona favorita'}<textarea className="letter-input" rows={12} value={gift.letter} maxLength={15000} onChange={e => set('letter', e.target.value)}/><small>Este texto es una inspiración. Cámbialo por tus propias palabras.</small></label><h3 className="subheading"><strong><b className="step-number">1</b>Primero, tu voz</strong> <span>OPCIONAL</span></h3><p className="form-description">Graba algo bonito o sube una nota que ya tengas.</p><button className={`button ${recording ? 'button-primary' : 'button-outline'} record-button`} disabled={busy} onClick={() => void record()}>{recording ? <Square size={16}/> : <Mic size={18}/>} {recording ? 'Detener grabación' : gift.voice ? 'Grabar de nuevo' : 'Grabar mi voz'}</button>{recording && <p className="recording-status" role="status">● Grabando… toca para terminar.</p>}{gift.voice && <div className="audio-upload"><audio controls src={resolve(gift.voice)} preload="metadata"/><button aria-label="Eliminar nota de voz" onClick={() => set('voice', '')}><Trash2 size={17}/></button></div>}{fileInput('voice', 'Subir una nota de voz', Upload)}<h3 className="subheading"><strong><b className="step-number">2</b>Después, un video</strong> <span>OPCIONAL</span></h3><p className="form-description">Aparecerá al final, después de tu nota de voz. La canción se detiene mientras se reproduce.</p>{gift.video && !isLink(gift.video) ? <><video className="video-upload-preview" controls playsInline preload="metadata" src={resolve(gift.video)} aria-label="Tu video"/><div className="media-row"><Film size={15}/> Video guardado<button onClick={() => set('video', '')}><Trash2 size={14}/> Quitar video</button></div></> : <>{fileInput('video', 'Subir un video', Film)}<label>O pega el enlace de un video<input type="url" inputMode="url" placeholder="https://youtu.be/…" maxLength={500} value={videoLink} onChange={e => { const value = e.target.value.trim(); setVideoLink(value); if (!value || isLink(value)) set('video', value); }}/><small>{videoLink && !isLink(videoLink) ? 'El enlace debe empezar con https://' : 'YouTube, Vimeo o un enlace directo a un video.'}</small></label></>}</>}
      {step === 5 && <><h2>Un enlace.<br/><em>Mil mariposas.</em></h2><p className="form-description">Tu regalo está casi listo. Míralo una vez más y hazlo llegar.</p><div className="gift-summary"><Lilies className="card-lilies"/><Heart size={28} strokeWidth={1.3}/><h3>{gift.title}</h3><p>Para {gift.recipient || '…'}, de {gift.sender || '…'}</p><span>{gift.photos.length} fotos · {gift.song ? 'Con su canción' : 'Sin canción'}{songCount ? ` · ${songCount} ${songCount === 1 ? 'canción' : 'canciones'} para elegir` : ''} · {gift.voice ? 'Con tu voz' : 'Carta personal'}{gift.video ? ' · Con video' : ''}</span></div><button className="button button-outline full-button" onClick={() => setPreview(true)}><Eye size={17}/> Previsualizar mi regalo</button><p className="publish-privacy"><LockKeyhole size={15}/> Cualquier persona con el enlace podrá ver las fotos, leer tu carta y escuchar el audio. Compártelo solo con quien tú elijas.</p><button className="button button-primary full-button" disabled={busy || recording || publish.isPending || create.isPending} onClick={() => void publishNow()}>{publish.isPending ? 'Guardando su historia…' : link ? <><RefreshCw size={16}/> Actualizar mi regalo</> : <>Publicar y generar enlace<ArrowRight size={17}/></>}</button>{link && <div className="share-result" role="status"><span><Check size={18}/> {pending ? 'Tienes cambios sin publicar. Toca “Actualizar mi regalo”.' : '¡Tu regalo está listo!'}</span><input aria-label="Enlace para compartir" readOnly value={link}/><button className="button button-outline full-button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setError('Selecciona el enlace y cópialo para compartirlo.'); } }}><Copy size={16}/>{copied ? '¡Enlace copiado!' : 'Copiar enlace'}</button><Link to="/ver/$id" params={{ id: link.split('/').at(-1) || '' }} className="text-link" target="_blank">Abrir mi regalo <ExternalLink size={15}/></Link><small>El enlace es el mismo aunque lo actualices, y funciona en otros dispositivos.</small></div>}<div className="new-gift"><small>¿Un pedido para otra pareja?</small><button className="button button-text" disabled={busy || recording || publish.isPending} onClick={startNew}><Sparkles size={15}/> Empezar un regalo nuevo</button></div><div className="backup-row"><button className="button button-outline" disabled={busy || recording} onClick={() => void exportJson()}><Download size={15}/> Exportar copia (JSON)</button><label className="button button-outline backup-import"><Upload size={15}/> Importar copia (JSON)<input type="file" accept="application/json,.json" aria-label="Importar copia JSON" disabled={busy || recording} onChange={e => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = ''; }}/></label></div></>}
      {busy && <p className="upload-status" role="status">Guardando tu archivo…</p>}{error && <p className="form-error" role="alert">{error}</p>}{step < 5 && <div className="form-navigation"><button className="button button-text" disabled={step === 0 || busy || recording} onClick={() => setStep(s => s - 1)}><ArrowLeft size={16}/> Atrás</button><button className="button button-primary" disabled={busy || recording} onClick={next}>Continuar <ArrowRight size={17}/></button></div>}
    </section><aside className="editor-preview"><div className="preview-label"><Eye size={15}/> UN VISTAZO A SU REGALO<span>EN VIVO</span></div><div className="preview-phone"><Lilies className="preview-lilies-top"/><span className="preview-eyebrow">UN REGALO SOLO PARA TI</span><h3>{gift.recipient || 'Su nombre'},<br/><em>{gift.sender || 'Tu nombre'}</em> te ha<br/>preparado algo.</h3><Envelope small/><span className="preview-open">Toca para abrir <Heart size={12}/></span><Lilies className="preview-lilies"/></div><button onClick={() => setPreview(true)} className="text-link"><Eye size={16}/> Ver experiencia completa</button><p>Pensado para verse bonito<br/>en su celular.</p></aside></main>
    <footer className="editor-footer"><Heart size={12}/> Cada detalle cuenta. Como cada día juntos.</footer>{preview && <div className="experience-modal"><Experience gift={previewGift} onClose={() => setPreview(false)}/></div>}
  </div>;
}
