import React,{useEffect,useState} from 'react';
type Result={id:string;body:string;created_at:string};
export function ConversationSearch({kind,id,ru}:{kind:'dm'|'group';id:string;ru:boolean}){
const [query,Q]=useState(''),[results,R]=useState<Result[]>([]),[error,E]=useState(''),[busy,B]=useState(false),[searched,S]=useState(false);
useEffect(()=>{Q('');R([]);E('');S(false)},[kind,id]);
return <details className="conversation-search"><summary>{ru?'Поиск по переписке':'Search conversation'}</summary><form onSubmit={async e=>{e.preventDefault();B(true);E('');try{const r=await fetch('/api/conversation-actions/'+kind+'/'+id+'/search?q='+encodeURIComponent(query));if(!r.ok)throw Error('HTTP '+r.status);R(await r.json());S(true)}catch(e){E(String(e))}finally{B(false)}}}><input aria-label={ru?'Поиск сообщений':'Search messages'} value={query} onChange={e=>Q(e.target.value)} minLength={2} maxLength={100} required/><button disabled={busy}>{ru?'Найти':'Search'}</button></form>{error&&<small role="alert">{error}</small>}{searched&&!results.length&&<p>{ru?'Ничего не найдено':'No results'}</p>}{results.map(m=><article key={m.id}><small>{new Date(m.created_at).toLocaleString(ru?'ru':'en')}</small><p>{m.body}</p></article>)}</details>
}
