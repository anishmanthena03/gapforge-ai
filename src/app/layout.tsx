import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'GapForge AI — Find the gaps worth researching',description:'Explore real research papers with GapForge AI, an open-source literature discovery workspace.'};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
