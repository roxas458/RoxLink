import React from 'react';
import type {Community} from '@roxlink/protocol';
export function CommunityRail({communities,selected,onSelect,onFriends,onCreate,t}:{communities:Community[];selected:string;onSelect:(id:string)=>void;onFriends:()=>void;onCreate:()=>void;t:(en:string,ru:string)=>string}){
return <nav className="rail"><button className="logo" title={t("Friends","Друзья")} onClick={onFriends}>R</button>{communities.map(c=><button key={c.id} title={c.name} className={selected===c.id?'active-server':''} onClick={()=>onSelect(c.id)}>{c.name.slice(0,2).toUpperCase()}</button>)}<button title={t('Create community','Создать сервер')} onClick={onCreate}>+</button></nav>
}
