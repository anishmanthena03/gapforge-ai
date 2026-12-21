import Link from 'next/link';
import {ArrowUpRight, BookOpenText} from 'lucide-react';
import {ThemeToggle} from './theme-toggle';
export function Header(){
 return <header className="topbar"><div className="topbar-inner"><Link href="/" className="brand" aria-label="GapForge AI home"><span className="brand-mark"><BookOpenText size={20}/></span><span>GapForge<span className="brand-ai"> AI</span></span></Link><nav className="topnav" aria-label="Main navigation"><Link href="/dashboard">Workspace</Link><Link href="/projects">Projects</Link><Link href="/research/new">Explore literature</Link><Link href="/research/map">Paper map</Link><Link href="/research/challenge">Challenge My Idea</Link></nav><div className="nav-actions"><ThemeToggle/><Link href="/research/new" className="nav-cta">Get started <ArrowUpRight size={15}/></Link></div></div></header>
}