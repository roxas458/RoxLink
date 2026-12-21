import React,{useEffect,useState} from 'react';
type Presence={id:string;online:boolean;last_active_at:string|null};
export function useFriendPresence(uid:string){
const [rows,R]=useState<Presence[]>([]);
useEffect(()=>{let live=true;const load=async()=>{try{const r=await fetch('/api/presence/friends');if(live)R(r.ok?await r.json():[])}catch{if(live)R([])}};void load();const timer=setInterval(load,30000);return()=>{live=false;clearInterval(timer)}},[uid]);return rows;
}
export function usePresenceHeartbeat(uid:string|undefined){
useEffect(()=>{if(!uid)return;const beat=()=>{if(!document.hidden)void fetch('/api/presence/heartbeat',{method:'POST'}).catch(()=>{})};beat();const timer=setInterval(beat,30000);document.addEventListener('visibilitychange',beat);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',beat)}},[uid]);
}
export function PresencePreference({ru}:{ru:boolean}){
const [value,V]=useState<boolean|null>(null),[busy,B]=useState(false),[error,E]=useState('');
useEffect(()=>{let live=true;void fetch('/api/presence/preferences').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(v=>{if(live)V(v.share_presence)}).catch(()=>{if(live)E(ru?'Не удалось загрузить настройку':'Unable to load preference')});return()=>{live=false}},[ru]);
return <div><label><input type="checkbox" checked={value===true} disabled={busy||value===null} onChange={async e=>{const next=e.target.checked;B(true);E('');try{const r=await fetch('/api/presence/preferences',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({share_presence:next})});if(!r.ok)throw Error('HTTP '+r.status);V(next);if(next)await fetch('/api/presence/heartbeat',{method:'POST'})}catch(e){E(String(e))}finally{B(false)}}}/>{ru?'Показывать друзьям онлайн и последнее посещение':'Share online and last active with friends'}</label>{error&&<small role="alert">{error}</small>}</div>
}
