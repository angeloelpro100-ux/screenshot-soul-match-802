import { Heart } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import lilies from '@/assets/lilies.asset.json';
export function Brand() { return <Link to="/" className="brand" aria-label="Nuestro Wrapped, inicio"><span className="brand-icon"><Heart size={19} strokeWidth={1.6} /></span><span>nuestro<span className="brand-italic">wrapped</span><span className="brand-dot">.</span></span></Link>; }
export function Lilies({ className = '' }: { className?: string }) { return <img src={lilies.url} alt="" aria-hidden="true" width={1024} height={1024} className={`lilies ${className}`} />; }
export function Envelope({ small = false }: { small?: boolean }) { return <div className={`envelope ${small ? 'envelope-small' : ''}`} aria-hidden="true"><div className="envelope-letter"><span>para ti, con todo mi amor</span><Heart size={21} /></div><div className="envelope-back"/><div className="envelope-front"/><div className="envelope-flap"/><div className="wax-seal"><Heart size={26} strokeWidth={1.5}/></div></div>; }

// The braided-cord frame of the cord slide, drawn as code: three strands (rose, gold, wine)
// weaving along a soft rounded path, with a small knot resting on each corner.
const CORD = { w: 360, h: 760, pad: 11, r: 38, wave: 58, amp: 4.6 };
type CordPt = [number, number, number, number];
function cordPoint(s: number): CordPt {
  const { w, h, pad: p, r } = CORD;
  const x0 = p, y0 = p, x1 = w - p, y1 = h - p;
  const ew = x1 - x0 - 2 * r, eh = y1 - y0 - 2 * r, q = Math.PI * r / 2;
  const arc = (cx: number, cy: number, a0: number) => (u: number): CordPt => { const a = a0 + u / r; return [cx + r * Math.cos(a), cy + r * Math.sin(a), -Math.sin(a), Math.cos(a)]; };
  const segs = [
    { len: ew, at: (u: number): CordPt => [x0 + r + u, y0, 1, 0] },
    { len: q, at: arc(x1 - r, y0 + r, -Math.PI / 2) },
    { len: eh, at: (u: number): CordPt => [x1, y0 + r + u, 0, 1] },
    { len: q, at: arc(x1 - r, y1 - r, 0) },
    { len: ew, at: (u: number): CordPt => [x1 - r - u, y1, -1, 0] },
    { len: q, at: arc(x0 + r, y1 - r, Math.PI / 2) },
    { len: eh, at: (u: number): CordPt => [x0, y1 - r - u, 0, -1] },
    { len: q, at: arc(x0 + r, y0 + r, Math.PI) },
  ];
  for (const seg of segs) { if (s <= seg.len) return seg.at(s); s -= seg.len; }
  return segs[0].at(0);
}
const CORD_LEN = 2 * (CORD.w - 2 * CORD.pad - 2 * CORD.r) + 2 * (CORD.h - 2 * CORD.pad - 2 * CORD.r) + 2 * Math.PI * CORD.r;
const CORD_STRANDS = [0, 2 * Math.PI / 3, 4 * Math.PI / 3].map(phase => {
  let d = '';
  for (let s = 0; s <= CORD_LEN; s += 2) {
    const [x, y, tx, ty] = cordPoint(s);
    const taper = Math.min(1, s / 44, (CORD_LEN - s) / 44);
    const off = CORD.amp * taper * Math.sin(2 * Math.PI * s / CORD.wave + phase);
    d += `${s ? 'L' : 'M'}${(x - ty * off).toFixed(1)} ${(y + tx * off).toFixed(1)}`;
  }
  return `${d}Z`;
});
function CordKnotMark({ cx, cy, deg, spin }: { cx: number; cy: number; deg: number; spin: number }) {
  const a = deg * Math.PI / 180;
  const x = (cx + CORD.r * Math.cos(a)).toFixed(1), y = (cy + CORD.r * Math.sin(a)).toFixed(1);
  return <g transform={`translate(${x} ${y}) rotate(${spin * 20})`} opacity={.95}>
    <ellipse rx={9} ry={3.8} fill="none" stroke="var(--rose)" strokeWidth={2.8} transform="rotate(26)" vectorEffect="non-scaling-stroke"/>
    <ellipse rx={9} ry={3.8} fill="none" stroke="var(--gold)" strokeWidth={2.8} transform="rotate(-30)" vectorEffect="non-scaling-stroke"/>
    <ellipse rx={7.6} ry={3.1} fill="none" stroke="var(--wine)" strokeWidth={2.4} transform="rotate(80)" vectorEffect="non-scaling-stroke"/>
  </g>;
}
export function CordFrame({ className = '' }: { className?: string }) {
  const { w, h, pad: p, r } = CORD;
  const x0 = p, y0 = p, x1 = w - p, y1 = h - p;
  const corners = [[x1 - r, y0 + r, -45, 1], [x1 - r, y1 - r, 45, -1], [x0 + r, y1 - r, 135, 1], [x0 + r, y0 + r, 225, -1]] as const;
  return <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    {CORD_STRANDS.map((d, i) => <path key={i} d={d} fill="none" stroke={['var(--rose)', 'var(--gold)', 'var(--wine)'][i]} strokeWidth={4.8} strokeLinecap="round" opacity={.88} vectorEffect="non-scaling-stroke"/>)}
    {corners.map(([cx, cy, deg, spin]) => <CordKnotMark key={deg} cx={cx} cy={cy} deg={deg} spin={spin}/>)}
  </svg>;
}
