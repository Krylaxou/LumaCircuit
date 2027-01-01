import {jsx as original,jsxs as many,Fragment} from 'react/jsx-runtime'
import dictionary from './fr.json'
const fr=localStorage.getItem('lc10-lang')==='fr'
document.documentElement.lang=fr?'fr':'en'
const messages:Record<string,string>=dictionary
function translate(value:unknown):unknown{
 if(Array.isArray(value))return value.map(translate)
 if(typeof value!=='string')return value
 const clean=value.trim()
 return Object.hasOwn(messages,clean)?value.replace(clean,()=>messages[clean]):value
}
function localized(factory:typeof original):typeof original{
 return (type,props,key)=>{
  if(fr&&typeof type==='string'&&props&&typeof props==='object'){
   const p={...props} as Record<string,unknown>
   if(type==='option'&&p.value===undefined&&typeof p.children==='string')p.value=p.children
   if(!['code','pre','textarea'].includes(type))p.children=translate(p.children)
   for(const attr of ['aria-label','title','placeholder','alt'])if(attr in p)p[attr]=translate(p[attr])
   return factory(type,p,key)
  }
  return factory(type,props,key)
 }
}
export {Fragment}
export const jsx=localized(original),jsxs=localized(many)
