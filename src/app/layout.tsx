import type {Metadata} from 'next';
import '@fontsource-variable/source-sans-3';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './globals.css';
import './globals-map.css';
import './studio.css';
import './identity.css';
export const metadata:Metadata={title:'GapForge AI | Research literature, clearly organized',description:'Search real academic literature, inspect primary sources, and develop better research questions.'};
const initTheme=`(function(){try{var saved=localStorage.getItem('gapforge-theme');var theme=(saved==='light'||saved==='dark')?saved:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;}catch(e){document.documentElement.dataset.theme='light';}})();`;
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:initTheme}}/></head><body>{children}</body></html>
}
