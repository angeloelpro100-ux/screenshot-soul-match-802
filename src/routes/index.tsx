import { createFileRoute } from '@tanstack/react-router';
import { queryOptions } from '@tanstack/react-query';
import { Heart, Image, Music2, Sparkles, LockKeyhole, Check } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Brand, Envelope, Lilies } from '@/components/brand';
import { Experience } from '@/components/experience';
import { demoGift, pageHead } from '@/lib/wrapped';
import { readHomeGift } from '@/lib/wrapped.functions';
const homeGiftQuery = queryOptions({ queryKey: ['home-gift'], queryFn: async () => await readHomeGift(), staleTime: 60000 });
export const Route = createFileRoute('/')({
  head: () => pageHead('Nuestro Wrapped · Tu historia, hecha regalo', 'Convierte sus recuerdos en una experiencia romántica con fotos, música y una carta. Crea un enlace para regalar.'),
  loader: async ({ context }) => {
    // The home page must always render: a database or network failure falls back to the landing.
    try { return await context.queryClient.ensureQueryData(homeGiftQuery); }
    catch (e) { console.error(e); return null; }
  },
  component: Home,
  pendingComponent: () => <div className="gift-page" aria-busy="true"><Lilies className="story-lilies"/><Lilies className="story-lilies-top"/></div>,
  errorComponent: () => <div className="home-page"><header className="site-header"><Brand/></header><main><section className="hero-section"><motion.div className="hero-copy"><h1>Hay historias que<br/>merecen volver<br/>a <em>sentirse.</em></h1><p>Recarga la página en un momento para ver su regalo.</p></motion.div></section></main></div>,
});
function Home() {
  const gift = Route.useLoaderData();
  const [demo, setDemo] = useState(false);
  // The home page is the gift itself when one is published; the landing stays as its fallback.
  if (gift) return <div className="gift-page"><Experience gift={gift}/></div>;
  return <div className="home-page">
    <header className="site-header"><Brand/><span className="header-note">Un poquito de ustedes. Mucho amor.</span></header>
    <main>
      <section className="hero-section">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }}>
          <div className="eyebrow"><span className="tiny-heart"><Heart size={12} fill="currentColor"/></span> SU HISTORIA, HECHA REGALO</div>
          <h1>Hay historias que<br/>merecen volver<br/>a <em>sentirse.</em></h1>
          <p>Sus fotos. Su canción. Todo eso que no siempre sabes<br className="desktop-break"/> cómo decir. Un Wrapped tan único como lo suyo.</p>
          <div className="hero-actions"><button className="button button-primary" onClick={() => setDemo(true)}>Ver un ejemplo <span className="play-circle">▷</span></button></div>
          <div className="hero-assurance"><Check size={14}/><span>Hecho por ti, para su persona favorita.</span></div>
        </motion.div>
        <motion.div className="hero-art" initial={{ opacity: 0, rotate: -3 }} animate={{ opacity: 1, rotate: 0 }} transition={{ duration: .9 }}>
          <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
          <span className="art-handwritten">Hay algo bonito para ti…</span><Sparkles className="art-sparkle sparkle-one" size={24} strokeWidth={1}/>
          <div className="art-envelope"><Envelope/></div><Lilies className="hero-lilies"/>
          <span className="floating-note note-memory"><Image size={15}/> Nuestros mejores momentos</span><span className="floating-note note-song"><Music2 size={15}/> Esa canción tan nuestra</span>
          <span className="art-bottom">un enlace. mil mariposas.</span><Heart className="art-heart" size={15}/>
        </motion.div>
      </section>
      <div className="love-strip"><span>NO ES SOLO UN RESUMEN. ES UN <em>“TE VOLVERÍA A ELEGIR”.</em></span><Heart size={16}/></div>
      <section className="details-section"><div className="section-heading"><span className="eyebrow">PEQUEÑOS RECUERDOS. GRANDES EMOCIONES.</span><h2>Todo lo suyo, <em>en un solo lugar.</em></h2><p>Una historia que se abre, se escucha y se siente.</p></div><div className="feature-grid">
        <article className="feature-card"><Lilies className="card-lilies"/><span className="feature-icon"><Image size={24} strokeWidth={1.5}/></span><span className="feature-number">01</span><h3>Los momentos que se quedan</h3><p>Fotos, fechas y esas pequeñas cosas que hicieron grande su historia.</p><span className="feature-tag">SU PROPIO ÁLBUM DE RECUERDOS</span></article>
        <article className="feature-card"><Lilies className="card-lilies"/><span className="feature-icon"><Music2 size={24} strokeWidth={1.5}/></span><span className="feature-number">02</span><h3>Con su propia banda sonora</h3><p>Su canción favorita y una nota de voz tuya. Porque tu voz también abraza.</p><span className="feature-tag">MÚSICA + TU VOZ</span></article>
        <article className="feature-card"><Lilies className="card-lilies"/><span className="feature-icon"><Heart size={24} strokeWidth={1.5}/></span><span className="feature-number">03</span><h3>Eso que sale del corazón</h3><p>Una carta para decirle todo. Sin prisa, sin límites para lo que sientes.</p><span className="feature-tag">UN FINAL MUY DE USTEDES</span></article>
      </div></section>
      <section className="how-section"><div><span className="eyebrow">DE TU CORAZÓN A SU PANTALLA</span><h2>Así de simple.<br/><em>Así de especial.</em></h2></div><div className="steps-list">{[['Hazlo suyo', 'Añade sus nombres, tus fotos y esos recuerdos favoritos.'], ['Ponle sentimiento', 'Elige su canción, graba tu voz y escribe desde el corazón.'], ['Regálale el enlace', 'Lo abre desde su celular. Sin cuentas, solo ustedes.']].map(([title, text], i) => <div className="how-step" key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{text}</p></div></div>)}</div></section>
      <section className="closing-card"><Lilies className="closing-lilies"/><span className="eyebrow">PARA ESA PERSONA QUE LO CAMBIA TODO</span><h2>Lo más bonito no se compra.<br/><em>Se recuerda. Se siente. Se regala.</em></h2><span className="privacy-note"><LockKeyhole size={12}/> Solo quien tenga tu enlace podrá abrirlo.</span></section>
    </main><footer className="site-footer"><Brand/><span>Hecho para historias como la suya. <Heart size={12}/></span><span>© 2026 Nuestro Wrapped</span></footer>
    {demo && <div className="experience-modal"><Experience gift={demoGift} onClose={() => setDemo(false)} demo/></div>}
  </div>;
}
