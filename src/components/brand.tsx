import { Heart } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import lilies from '@/assets/lilies.asset.json';
export function Brand() { return <Link to="/" className="brand" aria-label="Nuestro Wrapped, inicio"><span className="brand-icon"><Heart size={19} strokeWidth={1.6} /></span><span>nuestro<span className="brand-italic">wrapped</span><span className="brand-dot">.</span></span></Link>; }
export function Lilies({ className = '' }: { className?: string }) { return <img src={lilies.url} alt="" aria-hidden="true" width={1024} height={1024} className={`lilies ${className}`} />; }
export function Envelope({ small = false }: { small?: boolean }) { return <div className={`envelope ${small ? 'envelope-small' : ''}`} aria-hidden="true"><div className="envelope-letter"><span>para ti, con todo mi amor</span><Heart size={21} /></div><div className="envelope-back"/><div className="envelope-front"/><div className="envelope-flap"/><div className="wax-seal"><Heart size={26} strokeWidth={1.5}/></div></div>; }
