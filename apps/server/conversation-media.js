import express from 'express';
import {validId} from './permissions.js';
import {dmAccess,events} from './events.js';
export function conversationMedia(app,db,route){
const last=new Map();
const blocked='NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.sender) OR (blocked=$2 AND blocker=m.sender))';
for(const kind of ['dm','group']){
const dm=kind==='dm';
app.post('/api/conversation-media/'+kind+'/:id',express.raw({type:'application/octet-stream',limit:'2mb'}),route(async(req,res)=>{
const id=req.params.id,u=req.user.id,b=req.body;if(!validId(id)||!Buffer.isBuffer(b)||!b.length)return res.sendStatus(400);
let mime;if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';else if(b[0]===255&&b[1]===216&&b[2]===255)mime='image/jpeg';else if(b.subarray(0,5).toString()==='%PDF-')mime='application/pdf';else if(b.subarray(4,8).toString()==='ftyp')mime='video/mp4';else return res.sendStatus(415);
const now=Date.now();if(now-(last.get(u)||0)<10000)return res.sendStatus(429);last.set(u,now);if(last.size>10000)for(const [k,v] of last)if(now-v>60000)last.delete(k);
const filename=String(req.headers['x-filename']||'attachment').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'attachment';
const insert=dm?'INSERT INTO direct_messages(sender,recipient,body) SELECT $2,$1,$3 WHERE '+dmAccess:'INSERT INTO group_chat_messages(group_id,sender,body) SELECT group_id,user_id,$3 FROM group_chat_members WHERE group_id=$1 AND user_id=$2';
const r=await db.query('WITH m AS ('+insert+' RETURNING *) INSERT INTO conversation_media('+ (dm?'dm_id':'group_message_id')+',filename,mime,data) SELECT id,$3,$4,$5 FROM m RETURNING id::text,'+(dm?'dm_id':'group_message_id')+' AS message_id',[id,u,filename,mime,b]);if(!r.rowCount)return res.sendStatus(403);
const row=r.rows[0];const msg=(await db.query('SELECT * FROM '+(dm?'direct_messages':'group_chat_messages')+' WHERE id=$1',[row.message_id])).rows[0];if(msg)events.emit(dm?'dm':'group-message',msg);res.status(201).json(row);
}));
app.get('/api/conversation-media/'+kind+'/:id',route(async(req,res)=>{
const id=req.params.id,u=req.user.id;if(!validId(id))return res.sendStatus(400);
const sql=dm?'SELECT a.filename,a.mime,a.data FROM conversation_media a JOIN direct_messages m ON m.id=a.dm_id WHERE a.id=$1 AND (m.sender=$2 OR m.recipient=$2) AND EXISTS(SELECT 1 FROM friendships f WHERE f.accepted AND ((f.sender=m.sender AND f.recipient=m.recipient) OR (f.sender=m.recipient AND f.recipient=m.sender))) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=m.sender AND blocked=m.recipient) OR (blocked=m.sender AND blocker=m.recipient))':'SELECT a.filename,a.mime,a.data FROM conversation_media a JOIN group_chat_messages m ON m.id=a.group_message_id JOIN group_chat_members gm ON gm.group_id=m.group_id AND gm.user_id=$2 WHERE a.id=$1 AND '+blocked;
const r=(await db.query(sql,[id,u])).rows[0];if(!r)return res.sendStatus(404);res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});if(r.mime==='application/pdf')res.attachment(r.filename);res.type(r.mime).send(r.data);
}));
app.get('/api/conversation-media/'+kind+'/:id/list',route(async(req,res)=>{
const id=req.params.id,u=req.user.id;if(!validId(id))return res.sendStatus(400);
const sql=dm?'SELECT a.id::text,a.dm_id::text AS message_id,a.filename,a.mime FROM conversation_media a JOIN direct_messages m ON m.id=a.dm_id WHERE ((m.sender=$1 AND m.recipient=$2) OR (m.sender=$2 AND m.recipient=$1)) AND '+dmAccess:'SELECT a.id::text,a.group_message_id::text AS message_id,a.filename,a.mime FROM conversation_media a JOIN group_chat_messages m ON m.id=a.group_message_id JOIN group_chat_members gm ON gm.group_id=m.group_id AND gm.user_id=$2 WHERE m.group_id=$1 AND '+blocked;
res.json((await db.query(sql+' ORDER BY a.id DESC LIMIT 100',[id,u])).rows);
}));
}
}
