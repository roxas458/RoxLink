import React,{useEffect,useState} from 'react';
type Attachment={id:string;message_id:string;filename:string;mime:string};
export function useConversationMedia(kind:'dm'|'group',id:string,messages:unknown){
const [items,Items]=useState<Attachment[]>([]);
useEffect(()=>{let live=true;Items([]);if(id)void fetch('/api/conversation-media/'+kind+'/'+id+'/list').then(r=>r.ok?r.json():[]).then(v=>{if(live)Items(v)}).catch(()=>{});return()=>{live=false}},[kind,id,messages]);return items;
}
export function MediaPicker({kind,id,ru,onSent}:{kind:'dm'|'group';id:string;ru:boolean;onSent:()=>void}){
const [busy,B]=useState(false),[error,E]=useState('');
return <label className="conversation-media-picker" title={ru?'Вложение до 2 МБ':'Attachment up to 2 MB'}>📎<input aria-label={ru?'Прикрепить файл':'Attach file'} type="file" accept="image/png,image/jpeg,video/mp4,application/pdf" disabled={busy} onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;B(true);E('');try{if(f.size>2097152)throw Error('2 MB limit');const r=await fetch('/api/conversation-media/'+kind+'/'+id,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Filename':f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)},body:f});if(!r.ok)throw Error('HTTP '+r.status);onSent()}catch(e){E(String(e))}finally{B(false)}}}/>{error&&<small role="alert">{error}</small>}</label>
}
export function MessageMedia({kind,items,messageId}:{kind:'dm'|'group';items:Attachment[];messageId:string}){
const [preview,P]=useState('');return <>{items.filter(a=>a.message_id===messageId).map(a=>{const url='/api/conversation-media/'+kind+'/'+a.id;return <div key={a.id} className="message-media">{a.mime.startsWith('image/')?<button type="button" onClick={()=>P(url)}><img loading="lazy" src={url} alt={a.filename}/></button>:a.mime==='video/mp4'?<video controls preload="none" src={url}/>:<a href={url} download={a.filename}>{a.filename}</a>}</div>})}{preview&&<dialog open className="media-preview" onClick={()=>P('')} onKeyDown={e=>{if(e.key==='Escape')P('')}}><button autoFocus type="button" onClick={()=>P('')}>×</button><img src={preview} alt="Attachment"/></dialog>}</>
}
