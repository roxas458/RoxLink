import React from 'react';
import type {Message} from '@roxlink/protocol';
export function ChatStatus({error,reply,typing,onCancel,t}:{error:string;reply:Message|null;typing:Record<string,unknown>;onCancel:()=>void;t:(en:string,ru:string)=>string}){
return <><p role="alert" className="error">{error}</p>{reply&&<div className="reply-preview">{t("Replying to","Ответ пользователю")} {reply.username}: {reply.body.slice(0,100)} <button onClick={onCancel}>×</button></div>}{Object.keys(typing).length>0&&<small className="typing-indicator" aria-live="polite">{Object.keys(typing).slice(0,3).join(", ")} {t("typing…","печатает…")}</small>}</>
}
