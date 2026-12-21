import {ForwardMessage} from './forward-message';
import React,{useEffect,useState} from 'react';
type Msg={id:string;body:string};
type Detail={id:string;quote:string|null;pinned_at:string|null;reactions:{emoji:string;count:number;mine:boolean}[]};
export function useInteractions(kind:'dm'|'group',id:string,messages:unknown){
const [details,D]=useState<Detail[]>([]),[reply,R]=useState<Msg|null>(null),[revision,V]=useState(0);
const prefix='/api/conversation-actions/'+kind+'/'+id;
useEffect(()=>{D([]);R(null)},[prefix]);
useEffect(()=>{let active=true;if(id)void fetch(prefix+'/details').then(r=>r.ok?r.json():[]).then(v=>{if(active)D(v)}).catch(()=>{});return()=>{active=false}},[prefix,messages,revision]);
return {details,reply,R,prefix,refresh:()=>V(v=>v+1)};
}
type Actions=ReturnType<typeof useInteractions>;
export function InteractionMenu({a,m,ru,canPin}:{a:Actions;m:Msg;ru:boolean;canPin:boolean}){
const d=a.details.find(x=>x.id===m.id),[error,E]=useState('');
async function change(path:string,body:object){try{E('');const r=await fetch(a.prefix+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('HTTP '+r.status);a.refresh()}catch(e){E(String(e))}}
return <>{d?.quote&&<blockquote className="message-quote">{d.quote}</blockquote>}{d?.pinned_at&&<small>📌</small>}<details className="interaction-menu"><summary>{ru?'Действия':'Actions'}</summary><button type="button" onClick={()=>a.R(m)}>{ru?'Ответить':'Reply'}</button><ForwardMessage prefix={a.prefix} messageId={m.id} ru={ru}/>{canPin&&<button type="button" onClick={()=>void change('/pin',{messageId:m.id,pinned:!d?.pinned_at})}>{d?.pinned_at?(ru?'Открепить':'Unpin'):(ru?'Закрепить':'Pin')}</button>}{['👍','❤️','😂','🎉','😮'].map(emoji=><button type="button" key={emoji} aria-pressed={!!d?.reactions.find(r=>r.emoji===emoji)?.mine} onClick={()=>void change('/react',{messageId:m.id,emoji,remove:!!d?.reactions.find(r=>r.emoji===emoji)?.mine})}>{emoji}</button>)}</details>{d?.reactions.map(r=><button type="button" key={r.emoji} aria-pressed={r.mine} onClick={()=>void change('/react',{messageId:m.id,emoji:r.emoji,remove:r.mine})}>{r.emoji} {r.count}</button>)}{error&&<small role="alert">{error}</small>}</>
}
export function ReplyBar({a,ru}:{a:Actions;ru:boolean}){return a.reply?<div className="reply-bar"><span>{ru?'Ответ: ':'Reply: '}{a.reply.body}</span><button type="button" onClick={()=>a.R(null)}>×</button></div>:null}
export function PinnedMessages({a,messages,ru}:{a:Actions;messages:Msg[];ru:boolean}){const pins=a.details.filter(d=>d.pinned_at);return pins.length?<details className="conversation-search"><summary>{ru?'Закреплённые':'Pinned'} ({pins.length})</summary>{pins.map(p=><p key={p.id}>{messages.find(m=>m.id===p.id)?.body||p.id}</p>)}</details>:null}
