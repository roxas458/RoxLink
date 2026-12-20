// Session-only drafts: never persist private message text to disk.
const drafts=new Map<string,string>();
export function readDraft(user:string,kind:string,id:string){return drafts.get(JSON.stringify([user,kind,id]))||''}
export function writeDraft(user:string,kind:string,id:string,value:string){const key=JSON.stringify([user,kind,id]);if(!value){drafts.delete(key);return}drafts.delete(key);drafts.set(key,value.slice(0,2000));if(drafts.size>100)drafts.delete(drafts.keys().next().value!)}
export function uniqueMessages<T extends {id:string}>(messages:T[]):T[]{const seen=new Set<string>();return messages.filter(m=>{if(seen.has(m.id))return false;seen.add(m.id);return true})}
