// The two smallest pieces every page is made of.
export function el<T extends HTMLElement=HTMLElement>(name:string){return document.getElementById(name)! as T}
export const button=(op:string,text:string,style='',label='')=>`<button type="button" class="${style}" data-op="${op}"${label?' aria-label="'+label+'" title="'+label+'"':''}>${text}</button>`
