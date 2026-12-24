import { useHydrated } from '@tanstack/react-router';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, animate, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, Volume2, VolumeX, X, Play, Pause, RotateCcw, ImagePlus, Film, Music2, Pencil } from 'lucide-react';
import { Envelope, Lilies } from './brand';
import cordRope from '@/assets/cord-border.asset.json';
import lilyCorner from '@/assets/lily-corner.asset.json';
import cordKnot from '@/assets/cord-knot.asset.json';
import { musicStart, musicVolume, shownSongs, storySlides, videoEmbed, type Gift } from '@/lib/wrapped';
import { Link } from '@tanstack/react-router';

function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(0); const reduced = useReducedMotion();
  useEffect(() => { if (reduced) { setShown(value); return; } const control = animate(0, value, { duration: 1.4, onUpdate: n => setShown(Math.round(n)) }); return () => control.stop(); }, [value, reduced]);
  // --chars sizes the figure from its final length, so any number fits its card on one line.
  return <span className="clean-number" style={{ '--chars': Math.max(3, value.toLocaleString('es-MX').length) } as CSSProperties}>{shown.toLocaleString('es-MX')}</span>;
}
function Polaroid({ url, caption, onClick, lazy = false }: { url: string; caption: string; onClick?: (() => void) | undefined; lazy?: boolean }) { return <button className="polaroid" onClick={onClick} disabled={!onClick} aria-label={`Ampliar foto: ${caption || 'recuerdo'}`}>{url ? <img src={url} alt={caption || 'Un recuerdo juntos'} width={400} height={480} loading={lazy ? 'lazy' : 'eager'}/> : <div className="polaroid-empty"><Heart size={48} strokeWidth={1}/><span>Lo más bonito somos nosotros</span></div>}<span>{caption}</span></button>; }
/** Keeps each screen's colours: the classes are numbered as before the songs screen existed. */
const legacy = { envelope: '0', cord: 'cord', cover: '1', time: '2', numbers: '3', moments: '4', songs: 'songs', album: '5', letter: '6' } as const;
const clock = (s: number) => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

export function Experience({ gift, onClose, demo = false }: { gift: Gift; onClose?: () => void; demo?: boolean }) {
  const hydrated = useHydrated();
  const [slide, setSlide] = useState(0); const [muted, setMuted] = useState(false); const [started, setStarted] = useState(false); const [audioError, setAudioError] = useState('');
  const [voicePlaying, setVoicePlaying] = useState(false); const [duration, setDuration] = useState(0); const [voiceTime, setVoiceTime] = useState(0);
  const [videoActive, setVideoActive] = useState(false); const [embedOpen, setEmbedOpen] = useState(false); const [videoFailed, setVideoFailed] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0); const [zoom, setZoom] = useState<string | null>(null);
  // Stored songs play through fileEl (volume control that also works on phones); pasted links play through linkEl.
  const fileEl = useRef<HTMLAudioElement>(null); const linkEl = useRef<HTMLAudioElement>(null); const voice = useRef<HTMLAudioElement>(null);
  const track = useRef({ url: gift.song, start: gift.songStart, linked: false }); const [chosen, setChosen] = useState<number | null>(null);
  const order = storySlides(gift); const last = order.length - 1; const kind = order[Math.min(slide, last)]?.key ?? 'envelope';
  const picks = shownSongs(gift); const hasMusic = Boolean(gift.song) || picks.some(s => s.url);
  const player = () => (track.current.linked ? linkEl.current : fileEl.current);
  const load = (audio: HTMLAudioElement, url: string) => { if (audio.dataset['url'] !== url) { audio.dataset['url'] = url; audio.src = url; } }; const video = useRef<HTMLVideoElement>(null);
  const context = useRef<AudioContext | null>(null); const gain = useRef<GainNode | null>(null); const reduced = useReducedMotion();
  const embed = gift.video ? videoEmbed(gift.video) : null;
  const level = musicVolume(muted, voicePlaying, videoActive);

  // Phones ignore an audio element's own volume, so the song is routed through a gain control when the browser allows it.
  function wire() {
    const audio = fileEl.current; if (!audio || track.current.linked) return;
    if (context.current) { void context.current.resume(); return; }
    if (typeof window.AudioContext === 'undefined') return;
    try { const ctx = new window.AudioContext(); const node = ctx.createGain(); node.gain.value = level; ctx.createMediaElementSource(audio).connect(node); node.connect(ctx.destination); audio.volume = 1; context.current = ctx; gain.current = node; void ctx.resume(); } catch { /* the element's own volume is used instead */ }
  }
  function seekStart() { const audio = player(); if (!audio) return; try { audio.currentTime = musicStart(track.current.start, audio.duration); } catch { /* not seekable yet; onLoadedMetadata repeats it */ } }
  function playSong() { const audio = player(); if (!audio) return; audio.play().then(() => setAudioError('')).catch((e: unknown) => { if (!(e instanceof Error)) return; if (e.name === 'NotAllowedError') { setMuted(true); setAudioError('Toca el botón de sonido para activar su canción.'); } else if (e.name === 'NotSupportedError') setAudioError('Esta canción no se pudo reproducir. Elige otra.'); }); }

  useEffect(() => { const audio = player(); if (!audio) return; const node = gain.current; const ctx = context.current; if (!track.current.linked && node && ctx) { audio.volume = 1; node.gain.cancelScheduledValues(ctx.currentTime); node.gain.setTargetAtTime(level, ctx.currentTime, .12); return; } const animation = animate(audio.volume, level, { duration: .5, onUpdate: v => { audio.volume = v; } }); return () => animation.stop(); }, [level, chosen]);
  // One rule decides whether the song sounds: it has started, sound is on and no video is playing.
  useEffect(() => { const audio = player(); if (!audio) return; audio.muted = muted; if (started && !muted && !videoActive) { if (audio.paused) playSong(); } else audio.pause(); }, [started, muted, videoActive, chosen]);
  // The song starts on entering when the browser allows it; otherwise it starts with the tap that opens the envelope.
  useEffect(() => { track.current = { url: gift.song, start: gift.songStart, linked: false }; setChosen(null); linkEl.current?.pause(); const audio = fileEl.current; if (!audio || !gift.song) return; load(audio, gift.song); let live = true; audio.play().then(() => { if (live) { wire(); setStarted(true); } }).catch(() => {}); return () => { live = false; }; }, [gift.song]);
  useEffect(() => { if (voice.current) { voice.current.muted = muted; if (muted) voice.current.pause(); } if (video.current) video.current.muted = muted; }, [muted, slide]);
  useEffect(() => { if (kind !== 'letter') { voice.current?.pause(); setVideoActive(false); setEmbedOpen(false); } }, [kind]);
  useEffect(() => { const visible = () => { if (document.visibilityState === 'visible') void context.current?.resume(); }; document.addEventListener('visibilitychange', visible); return () => { document.removeEventListener('visibilitychange', visible); void context.current?.close(); context.current = null; gain.current = null; }; }, []);
  useEffect(() => { const keyboard = (e: KeyboardEvent) => { if (zoom) { if (e.key === 'Escape') setZoom(null); return; } if (e.target instanceof HTMLInputElement || e.target instanceof HTMLVideoElement) return; if (e.key === 'ArrowRight') setSlide(s => Math.min(last, s + 1)); if (e.key === 'ArrowLeft') setSlide(s => Math.max(0, s - 1)); }; window.addEventListener('keydown', keyboard); return () => window.removeEventListener('keydown', keyboard); }, [zoom, last]);

  function open() { if (track.current.url && player()) { wire(); if (!started) seekStart(); if (!muted) playSong(); setStarted(true); } setSlide(1); }
  function toggleMute() {
    const next = !muted; setMuted(next);
    const audio = player();
    if (next) { audio?.pause(); voice.current?.pause(); return; }
    if (track.current.url && audio && !videoActive) { wire(); audio.muted = false; if (!started) { seekStart(); setStarted(true); } playSong(); }
  }
  /** Tapping a song plays it from its start second and keeps it as the music for the rest of the story. */
  function choose(index: number) {
    const pick = picks[index]; if (!pick?.url) return;
    const next = pick.linked ? linkEl.current : fileEl.current; if (!next) return;
    (pick.linked ? fileEl.current : linkEl.current)?.pause();
    track.current = { url: pick.url, start: pick.start, linked: pick.linked };
    load(next, pick.url); wire(); next.muted = false; next.volume = !pick.linked && gain.current ? 1 : musicVolume(false, false, false);
    seekStart(); setMuted(false); setStarted(true); setChosen(index); playSong();
  }
  function toggleVoice() {
    const audio = voice.current; if (!audio) return;
    if (!audio.paused) { audio.pause(); return; }
    video.current?.pause(); setEmbedOpen(false); setVideoActive(false);
    if (muted) { wire(); setMuted(false); }
    audio.muted = false; audio.play().then(() => setAudioError('')).catch(() => setAudioError('No pudimos reproducir la nota de voz.'));
  }
  /** Recordings report no length until the browser is sent to the end once. */
  function readDuration(audio: HTMLAudioElement) {
    if (Number.isFinite(audio.duration)) { setDuration(audio.duration); return; }
    if (audio.readyState < 1 || !audio.paused) return;
    audio.addEventListener('durationchange', () => { if (Number.isFinite(audio.duration)) audio.currentTime = 0; }, { once: true }); audio.currentTime = 1e101;
  }
  // The file can finish loading before the page is interactive, so the length is also read on arrival.
  useEffect(() => { if (voice.current) readDuration(voice.current); }, [gift.voice]);
  function restart() { voice.current?.pause(); setStarted(false); setSlide(0); }

  return <div className={`story story-${legacy[kind]}`}>
    {hasMusic && <><audio ref={fileEl} crossOrigin="anonymous" preload="auto" onLoadedMetadata={e => { if (e.currentTarget === player()) seekStart(); }} onEnded={e => { if (e.currentTarget !== player()) return; seekStart(); if (started && !muted && !videoActive) playSong(); }} onError={() => setAudioError('La canción no está disponible. Puedes seguir viendo tu regalo.')}/>
    <audio ref={linkEl} preload="auto" onLoadedMetadata={e => { if (e.currentTarget === player()) seekStart(); }} onEnded={e => { if (e.currentTarget !== player()) return; seekStart(); if (started && !muted && !videoActive) playSong(); }} onError={() => setAudioError('Esta canción no se pudo reproducir. Elige otra.')}/></>}
    {gift.voice && <audio ref={voice} src={gift.voice} preload="metadata"
      onLoadedMetadata={e => readDuration(e.currentTarget)} onDurationChange={e => { if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration); }}
      onTimeUpdate={e => setVoiceTime(e.currentTarget.currentTime)} onPlay={() => setVoicePlaying(true)} onPause={() => setVoicePlaying(false)} onEnded={() => setVoicePlaying(false)}/>}
    <header className="story-header"><div className="story-progress" aria-label={`Pantalla ${slide + 1} de ${order.length}`}>{order.map(({ key, name }, i) => <button key={key} aria-label={`Ir a ${name}`} onClick={() => i === 1 && slide === 0 ? open() : setSlide(i)}><span className={i <= slide ? 'filled' : ''}/></button>)}</div><div className="story-topline"><span><Heart size={14}/> nuestro wrapped {demo && <small>· EJEMPLO</small>}</span><div><button onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}>{muted ? <VolumeX size={19}/> : <Volume2 size={19}/>}</button>{onClose && <button onClick={onClose} aria-label="Cerrar experiencia"><X size={20}/></button>}</div></div></header>
    {audioError && <p className="story-audio-error" role="status">{audioError}</p>}
    <AnimatePresence mode="wait"><motion.section key={slide} className="story-content" initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .3 }}>
      {kind === 'envelope' && <div className="envelope-slide">{!demo && <Link to="/crear" className="edit-pencil" aria-label="Personalizar este regalo"><Pencil size={15}/></Link>}<Lilies className="story-lilies-top"/><span className="eyebrow">UN REGALO SOLO PARA TI</span><h1>{gift.recipient},<br/><em>{gift.sender}</em> te ha<br/>preparado algo.</h1><button className="open-envelope" disabled={!hydrated} onClick={open} aria-label="Abrir el sobre"><Envelope small/></button><button className="button button-primary" disabled={!hydrated} onClick={open}>Toca para abrir <Heart size={16}/></button><p>Algunas historias merecen sentirse otra vez.</p><Lilies className="story-lilies"/></div>}
      {kind === 'cord' && <div className="cord-slide">{['tl', 'tr', 'bl', 'br'].map(c => <img key={c} className={`stage-lily stage-lily-${c}`} src={lilyCorner.url} alt="" aria-hidden="true" width={640} height={640}/>)}<img className="stage-rope" src={cordRope.url} alt="" aria-hidden="true" width={720} height={1121}/><h2 className="cord-title">TRES DOBLECES</h2><p className="cord-vow">Yo contigo, tú conmigo y <strong>Dios</strong> con nosotros.</p><img className="cord-knot" src={cordKnot.url} alt="Nudo de tres cuerdas: rosa, negra y dorada" width={480} height={480}/><blockquote className="cord-verse">«Y si alguno prevalece contra uno, dos le resistirán; y cordón de tres dobleces no se rompe pronto.»<cite>— Eclesiastés 4:12</cite></blockquote><button className="button button-primary" onClick={() => setSlide(s => Math.min(last, s + 1))}>Continuar</button></div>}
      {kind === 'cover' && <div className="cover-slide"><span className="eyebrow">NUESTRA PEQUEÑA GRAN HISTORIA</span><h1>{gift.title}</h1><p className="story-subtitle">para {gift.recipient}, de {gift.sender}</p><Polaroid url={gift.cover} caption={gift.caption} onClick={gift.cover ? () => setZoom(gift.cover) : undefined}/><Lilies className="story-lilies"/><span className="handwritten">Mi parte favorita del año: tú.</span></div>}
      {kind === 'time' && <div className="time-slide"><span className="eyebrow">Y ESTO ES SOLO EL COMIENZO</span><h2>Desde que<br/><em>nos conocemos…</em></h2><div className="days-number"><Counter value={gift.days}/></div><span className="days-label">días juntos</span>{gift.startDate && <p className="time-date">Desde el {gift.startDate.split('-').reverse().join('/')}</p>}{gift.fact && <div className="fact-badge"><Heart size={16}/>{gift.fact}</div>}<span className="handwritten">Y me quedaría todos los que vienen.</span></div>}
      {kind === 'numbers' && <div className="numbers-slide"><Lilies className="story-lilies-top"/><span className="eyebrow">NO TODO SE PUEDE CONTAR, PERO…</span><h2>Lo nuestro<br/><em>en cifras.</em></h2><div className="stat-list"><div className="stat-card"><Counter value={gift.kisses}/><span>besos (y nos faltan muchos)</span></div><div className="stat-card filled"><Counter value={gift.loves}/><span>veces que dijimos “te amo”</span></div>{gift.quieros > 0 && <div className="stat-card"><Counter value={gift.quieros}/><span>veces que dijimos “te quiero”</span></div>}</div><span className="handwritten">Un amor que no cabe en números.</span><Lilies className="story-lilies"/></div>}
      {kind === 'moments' && <div className="moments-slide"><Lilies className="story-lilies-top"/><span className="eyebrow">SI PUDIERA VOLVER A UN INSTANTE…</span><h2>Nuestro top <em>5.</em></h2><div className="moments-list">{gift.moments.map((m, i) => <div key={i}><span>0{i + 1}</span><div><h3>{m.title || 'Un momento inolvidable'}</h3><p>{m.date}</p></div><Heart size={15}/></div>)}</div>{gift.photos.length > 0 && <div className="mini-polaroids">{gift.photos.slice(0, 3).map((p, i) => <Polaroid key={i} url={p.url} caption={p.caption} onClick={() => setZoom(p.url)}/>)}</div>}</div>}
      {kind === 'songs' && <div className="songs-slide"><Lilies className="story-lilies-top"/><span className="eyebrow">NUESTRA BANDA SONORA</span><h2>Canciones que me<br/><em>recuerdan a ti.</em></h2><p className="songs-hint">Estas canciones me recuerdan a vos. Elegí tu favorita para acompañar todo lo que te preparé.</p><div className="song-list">{picks.map((s, i) => <button key={i} className={`song-card${chosen === i ? ' chosen' : ''}`} disabled={!s.url} aria-pressed={chosen === i} onClick={() => choose(i)}><span className="song-art">{s.cover ? <img src={s.cover} alt="" width={56} height={56}/> : <Music2 size={20} strokeWidth={1.5}/>}</span><span className="song-text"><strong>{s.title || 'Nuestra canción'}</strong>{s.artist && <span>{s.artist}</span>}{s.note && <em>{s.note}</em>}</span><span className="song-state">{chosen === i ? <><Volume2 size={15}/><small>{muted ? 'Elegida' : 'Sonando'}</small></> : s.url ? <Play size={15}/> : null}</span></button>)}</div><Lilies className="story-lilies"/></div>}
      {kind === 'album' && <div className="collage-slide"><Lilies className="story-lilies-top"/><span className="eyebrow">PEDACITOS DE NUESTRA HISTORIA</span><h2>Contigo, todo<br/><em>es un recuerdo bonito.</em></h2>{gift.photos.length ? <><div className="photo-carousel" onClick={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onScroll={e => { const node = e.currentTarget; const width = node.firstElementChild?.getBoundingClientRect().width || 1; setPhotoIndex(Math.min(gift.photos.length - 1, Math.round(node.scrollLeft / (width + 20)))); }}>{gift.photos.map((p, i) => <div className="carousel-item" key={i}><Polaroid lazy url={p.url} caption={p.caption} onClick={() => setZoom(p.url)}/></div>)}</div><span className="photo-count">{photoIndex + 1} / {gift.photos.length}</span><p className="swipe-hint">Desliza para revivirlos <ChevronRight size={14}/></p></> : <div className="empty-album"><ImagePlus size={32}/><p>Los recuerdos más bonitos<br/>también viven en el corazón.</p></div>}<Lilies className="story-lilies"/></div>}
      {kind === 'letter' && <div className="letter-slide"><Lilies className="story-lilies-top"/><span className="eyebrow">Y SI SOLO PUDIERA DECIRTE UNA COSA…</span><div className="letter-paper"><h2>Para {gift.recipient},</h2><p>{gift.letter}</p><span className="letter-signature">Con todo mi amor,<br/>{gift.sender} <Heart size={18}/></span></div>
        {gift.voice && <section className="finale-block" aria-label="Nota de voz"><span className="finale-label"><b>01</b> PRIMERO, ESCÚCHAME</span><div className="voice-player"><button onClick={toggleVoice} aria-label={voicePlaying ? 'Pausar nota de voz' : 'Reproducir nota de voz'}>{voicePlaying ? <Pause size={19}/> : <Play size={19}/>}</button><div><span>Un abrazo en mi voz</span><input type="range" className="voice-progress" aria-label="Progreso de la nota de voz" min={0} max={duration || Math.max(voiceTime, 1)} step={0.1} value={Math.min(voiceTime, duration || voiceTime)} onChange={e => { if (voice.current) { voice.current.currentTime = Number(e.target.value); setVoiceTime(Number(e.target.value)); } }}/></div><span className="voice-time">{clock(voiceTime)} / {clock(duration)}</span></div></section>}
        {gift.video && <section className="finale-block" aria-label="Video"><span className="finale-label"><b>{gift.voice ? '02' : '01'}</b> {gift.voice ? 'Y AHORA, MÍRANOS' : 'MIRA ESTO'}</span><div className="video-frame">{embed ? (embedOpen ? <><iframe src={embed} title="Nuestro video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/><button className="video-close" onClick={() => { setEmbedOpen(false); setVideoActive(false); }}><X size={14}/> Cerrar video</button></> : <button className="video-poster" onClick={() => { voice.current?.pause(); setVideoActive(true); setEmbedOpen(true); }} aria-label="Reproducir video"><span><Play size={24}/></span>Ver nuestro video</button>) : videoFailed ? <a className="video-poster" href={gift.video} target="_blank" rel="noreferrer"><span><Film size={24}/></span>Abrir nuestro video</a> : <video ref={video} src={gift.video} controls playsInline preload="metadata" muted={muted} aria-label="Nuestro video" onPlay={() => { voice.current?.pause(); setVideoActive(true); }} onPause={() => setVideoActive(false)} onEnded={() => setVideoActive(false)} onError={() => { setVideoFailed(true); setVideoActive(false); }}/>}</div></section>}
        <button className="restart-story" onClick={restart}><RotateCcw size={14}/> Volver a sentirlo</button></div>}
    </motion.section></AnimatePresence>
    {slide > 0 && <nav className="story-navigation"><button onClick={() => setSlide(s => Math.max(0, s - 1))} aria-label="Pantalla anterior"><ChevronLeft size={20}/></button><span>{order[slide]?.name} <span>· {slide + 1} / {order.length}</span></span><button onClick={() => setSlide(s => Math.min(last, s + 1))} aria-label="Pantalla siguiente" disabled={slide >= last}><ChevronRight size={20}/></button></nav>}
    {slide > 0 && slide < last && <><button className="story-tap tap-left" aria-label="Retroceder tocando izquierda" onClick={() => setSlide(s => Math.max(0, s - 1))}/><button className="story-tap tap-right" aria-label="Avanzar tocando derecha" onClick={() => setSlide(s => Math.min(last, s + 1))}/></>}
    {zoom && <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="Foto ampliada" onClick={() => setZoom(null)}><button aria-label="Cerrar foto" onClick={() => setZoom(null)}><X/></button><img src={zoom} alt="Recuerdo ampliado" onClick={e => e.stopPropagation()}/></div>}
  </div>;
}
