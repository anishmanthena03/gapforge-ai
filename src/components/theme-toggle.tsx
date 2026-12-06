'use client';
import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';
type Theme='light'|'dark';
export function ThemeToggle(){
  const [theme,setTheme]=useState<Theme>('light');
  useEffect(()=>{
    const current=document.documentElement.dataset.theme;
    const timer=window.setTimeout(()=>setTheme(current==='dark'?'dark':'light'),0);\n    return ()=>window.clearTimeout(timer);
  },[]);
  function toggle(){
    const next=theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=next;
    document.documentElement.style.colorScheme=next;
    try{localStorage.setItem('gapforge-theme',next);}catch{}
    setTheme(next);
  }
  return <button className="theme-toggle" type="button" onClick={toggle} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title={theme==='dark'?'Light mode':'Dark mode'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}<span>{theme==='dark'?'Light':'Dark'}</span></button>
}