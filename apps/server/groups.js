import express from 'express';
import {validId} from './permissions.js';
import {events,dmAccess} from './events.js';
export function groupRoutes(app,db,route){
const member=async(g,u)=>(await db.query('SELECT 1 FROM group_chat_members WHERE group_id=$1 AND user_id=$2',[g,u])).rowCount;
app.post('/api/groups/:id/receipt',route(async(req,res)=>{
const g=req.params.id,u=req.user.id,m=req.body.messageId,read=req.body.read;
if(!validId(g)||!validId(m)||typeof read!=='boolean')return res.sendStatus(400);
const r=await db.query('INSERT INTO group_message_receipts(message_id,user_id,read_at) SELECT msg.id,$2,CASE WHEN $4::boolean THEN now() ELSE NULL END FROM group_chat_messages msg JOIN group_chat_members gm ON gm.group_id=msg.group_id AND gm.user_id=$2 WHERE msg.group_id=$1 AND msg.id=$3 AND msg.sender<>$2 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=msg.sender) OR (blocked=$2 AND blocker=msg.sender)) ON CONFLICT(message_id,user_id) DO UPDATE SET read_at=COALESCE(group_message_receipts.read_at,EXCLUDED.read_at) RETURNING message_id',[g,u,m,read]);res.sendStatus(r.rowCount?204:403);
}));
app.post('/api/groups/:id/read',route(async(req,res)=>{
const g=req.params.id,u=req.user.id,m=req.body.messageId;
if(!validId(g)||!validId(m))return res.sendStatus(400);
if(!await member(g,u))return res.sendStatus(403);
await db.query('INSERT INTO group_message_receipts(message_id,user_id,read_at) SELECT msg.id,$2,now() FROM group_chat_messages msg JOIN group_chat_members gm ON gm.group_id=msg.group_id AND gm.user_id=$2 WHERE msg.group_id=$1 AND msg.id<=$3 AND msg.sender<>$2 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=msg.sender) OR (blocked=$2 AND blocker=msg.sender)) ON CONFLICT(message_id,user_id) DO UPDATE SET read_at=EXCLUDED.read_at WHERE group_message_receipts.read_at IS NULL',[g,u,m]);res.sendStatus(204);
}));
app.get('/api/groups/:id/image',route(async(req,res)=>{
if(!validId(req.params.id))return res.sendStatus(400);
const r=await db.query('SELECT g.image FROM group_chats g JOIN group_chat_members m ON m.group_id=g.id WHERE g.id=$1 AND m.user_id=$2',[req.params.id,req.user.id]);if(!r.rows[0]?.image)return res.sendStatus(404);
res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}).type('jpeg').send(r.rows[0].image);
}));
app.post('/api/groups/:id/image',express.raw({type:'application/octet-stream',limit:'512kb'}),route(async(req,res)=>{
const b=req.body;if(!validId(req.params.id)||!Buffer.isBuffer(b)||b.length<4||b[0]!==255||b[1]!==216||b[2]!==255||b[b.length-2]!==255||b[b.length-1]!==217)return res.sendStatus(400);
const r=await db.query('UPDATE group_chats SET image=$3 WHERE id=$1 AND owner_id=$2',[req.params.id,req.user.id,b]);res.sendStatus(r.rowCount?204:403);
}));
app.post('/api/groups/:id/image/remove',route(async(req,res)=>{
if(!validId(req.params.id))return res.sendStatus(400);const r=await db.query('UPDATE group_chats SET image=NULL WHERE id=$1 AND owner_id=$2',[req.params.id,req.user.id]);res.sendStatus(r.rowCount?204:403);
}));
const name=v=>typeof v==='string'&&v.trim().length>0&&v.length<=80;
app.get('/api/groups',route(async(req,res)=>res.json((await db.query('SELECT g.id,g.name,g.owner_id,(g.image IS NOT NULL) AS has_image,latest.body AS last_body,latest.created_at AS last_at,(SELECT count(*)::int FROM group_chat_messages msg WHERE msg.group_id=g.id AND msg.sender<>$1 AND NOT EXISTS(SELECT 1 FROM group_message_receipts r WHERE r.message_id=msg.id AND r.user_id=$1 AND r.read_at IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=msg.sender) OR (blocked=$1 AND blocker=msg.sender))) AS unread FROM group_chats g JOIN group_chat_members m ON m.group_id=g.id LEFT JOIN LATERAL (SELECT body,created_at FROM group_chat_messages msg WHERE msg.group_id=g.id AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=msg.sender) OR (blocked=$1 AND blocker=msg.sender)) ORDER BY msg.id DESC LIMIT 1) latest ON true WHERE m.user_id=$1 ORDER BY latest.created_at DESC NULLS LAST,g.id DESC',[req.user.id])).rows)));
app.post('/api/groups',route(async(req,res)=>{
if(!name(req.body.name))return res.sendStatus(400);
const r=await db.query('WITH g AS (INSERT INTO group_chats(name,owner_id) VALUES($1,$2) RETURNING *) INSERT INTO group_chat_members(group_id,user_id) SELECT id,owner_id FROM g RETURNING group_id',[req.body.name.trim(),req.user.id]);res.status(201).json(r.rows[0]);
}));
app.post('/api/groups/:id/rename',route(async(req,res)=>{
if(!validId(req.params.id)||!name(req.body.name))return res.sendStatus(400);
const r=await db.query('UPDATE group_chats SET name=$3 WHERE id=$1 AND owner_id=$2',[req.params.id,req.user.id,req.body.name.trim()]);res.sendStatus(r.rowCount?204:403);
}));
app.post('/api/groups/:id/invite',route(async(req,res)=>{
const g=req.params.id,u=req.user.id,v=req.body.userId;if(!validId(g)||!validId(v)||String(u)===String(v))return res.sendStatus(400);
if(!(await db.query('SELECT 1 WHERE '+dmAccess,[u,v])).rowCount)return res.sendStatus(403);
const r=await db.query('INSERT INTO group_chat_members(group_id,user_id) SELECT id,$3 FROM group_chats WHERE id=$1 AND owner_id=$2 ON CONFLICT DO NOTHING',[g,u,v]);res.sendStatus(r.rowCount?204:403);
}));
app.post('/api/groups/:id/remove',route(async(req,res)=>{
const g=req.params.id,u=req.user.id,v=req.body.userId;if(!validId(g)||!validId(v)||String(u)===String(v))return res.sendStatus(400);
const r=await db.query('DELETE FROM group_chat_members m USING group_chats g WHERE m.group_id=g.id AND g.id=$1 AND g.owner_id=$2 AND m.user_id=$3',[g,u,v]);res.sendStatus(r.rowCount?204:403);
}));
app.get('/api/groups/:id/members',route(async(req,res)=>{
const g=req.params.id;if(!validId(g))return res.sendStatus(400);if(!await member(g,req.user.id))return res.sendStatus(403);
res.json((await db.query('SELECT u.id,u.username FROM users u JOIN group_chat_members m ON m.user_id=u.id WHERE m.group_id=$1',[g])).rows);
}));
app.get('/api/groups/:id/messages',route(async(req,res)=>{
const g=req.params.id,u=req.user.id;if(!validId(g))return res.sendStatus(400);if(!await member(g,u))return res.sendStatus(403);
const before=req.query.before??null;if(before!==null&&!validId(before))return res.sendStatus(400);
res.json((await db.query(`SELECT m.*,u.username,CASE WHEN m.sender=$2 THEN (SELECT COALESCE(json_agg(json_build_object('user_id',r.user_id::text,'delivered_at',r.delivered_at,'read_at',r.read_at)),'[]'::json) FROM group_message_receipts r JOIN group_chat_members gm ON gm.group_id=m.group_id AND gm.user_id=r.user_id WHERE r.message_id=m.id) ELSE '[]'::json END AS receipts FROM group_chat_messages m JOIN users u ON u.id=m.sender WHERE m.group_id=$1 AND ($3::bigint IS NULL OR m.id<$3) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.sender) OR (blocked=$2 AND blocker=m.sender)) ORDER BY m.id DESC LIMIT 100`,[g,u,before])).rows.reverse());
}));
app.post('/api/groups/:id/messages',route(async(req,res)=>{
const g=req.params.id,u=req.user.id,b=req.body.body,reply=req.body.replyTo??null;if((reply!==null&&!validId(reply))||!validId(g)||typeof b!=='string'||!b.trim()||b.length>2000)return res.sendStatus(400);
const r=await db.query('INSERT INTO group_chat_messages(group_id,sender,body,reply_to) SELECT group_id,user_id,$3,$4 FROM group_chat_members WHERE group_id=$1 AND user_id=$2 AND ($4::bigint IS NULL OR EXISTS(SELECT 1 FROM group_chat_messages m WHERE m.id=$4 AND m.group_id=$1 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.sender) OR (blocked=$2 AND blocker=m.sender)))) RETURNING *',[g,u,b.trim(),reply]);if(!r.rowCount)return res.sendStatus(403);events.emit('group-message',r.rows[0]);res.status(201).json(r.rows[0]);
}));
}
