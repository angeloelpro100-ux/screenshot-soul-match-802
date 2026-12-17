import { createFileRoute, notFound, Link } from '@tanstack/react-router';
import { queryOptions } from '@tanstack/react-query';
import { readGift } from '@/lib/wrapped.functions';
import { pageHead } from '@/lib/wrapped';
import { Experience } from '@/components/experience';
const giftQuery = (id: string) => queryOptions({ queryKey: ['gift', id], queryFn: async () => { const gift = await readGift({ data: { id } }); if (!gift) throw notFound(); return gift; }, staleTime: 60000 });
export const Route = createFileRoute('/ver/$id')({
  head: () => ({ ...pageHead('Un regalo para ti · Nuestro Wrapped', 'Alguien te ha preparado algo muy especial. Abre tu regalo.'), meta: [...pageHead('Un regalo para ti · Nuestro Wrapped', 'Alguien te ha preparado algo muy especial.').meta, { name: 'robots', content: 'noindex, nofollow' }] }),
  loader: async ({ params, context }) => { if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound(); return context.queryClient.ensureQueryData(giftQuery(params.id)); },
  pendingComponent: () => <div className="gift-message"><p>Preparando algo bonito…</p></div>,
  errorComponent: ({ reset }) => <div className="gift-message"><h1>No pudimos abrir el regalo</h1><p>Revisa tu conexión e inténtalo otra vez.</p><button className="button button-primary" onClick={() => { window.location.reload(); reset(); }}>Reintentar</button></div>,
  notFoundComponent: () => <div className="gift-message"><h1>Este regalo no está disponible</h1><p>Comprueba que tienes el enlace completo.</p><Link to="/" className="button button-primary">Volver al inicio</Link></div>,
  component: GiftPage,
});
// The gift travels with the page, so the phone keeps the file addresses the server rendered.
function GiftPage() { const data = Route.useLoaderData(); return <div className="gift-page"><Experience gift={data}/></div>; }
