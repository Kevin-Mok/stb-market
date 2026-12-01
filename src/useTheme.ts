import {useEffect,useLayoutEffect,useState} from 'react'
import {prefix,type Role} from './store'

type Theme='light'|'dark'
type Themes=Partial<Record<Role,Theme>>
const key=(role:Role)=>prefix+'theme.'+role

function storedThemes():Themes {
  const values:Themes={}
  try {
    for(const role of ['guest','buyer','seller'] as const){
      if(localStorage.getItem(key(role))==='light')values[role]='light'
    }
  }catch{/* Theme changes still work for this visit. */}
  return values
}

export function useTheme(role:Role) {
  const [values,setValues]=useState<Themes>(storedThemes)
  const theme=values[role]??'dark'
  useLayoutEffect(()=>{
    document.documentElement.dataset.theme=theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='light'?'#f3f4f7':'#090b10')
  },[theme])
  useEffect(()=>{
    function sync(e:StorageEvent){if(e.key===null||e.key.startsWith(prefix+'theme.'))setValues(storedThemes())}
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  function toggleTheme(){
    const next=theme==='dark'?'light':'dark'
    setValues(current=>({...current,[role]:next}))
    try{localStorage.setItem(key(role),next)}catch{/* Session-only preference. */}
  }
  return {theme,toggleTheme,resetTheme:()=>setValues({})}
}
