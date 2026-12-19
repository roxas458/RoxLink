import {communityAdmin} from './community-admin.js';
import {profileImages} from './profile-images.js';
import {accountRoutes} from './account.js';
import {mediaRoutes} from './media.js';
import {socialRoutes} from './social.js';
import {communityRoutes} from './community.js';
import express from 'express';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import {randomBytes,createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {parse,serialize} from 'cookie';
import {WebSocketServer,WebSocket} from 'ws';
const app=express(), db=new pg.Pool({connectionString:process.env.DATABASE_URL});
const origin=process.env.APP_ORIGIN || 'http://localhost:5173';
const hash=t=>createHash('sha256').update(t).digest('hex');
app.use(express.json({limit:'16kb'}));
app.use('/api',(req,res,next)=>{if(req.method!=='GET' && req.headers.origin!==origin)return res.sendStatus(403);next()});
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
async function user(req){const token=parse(req.headers.cookie||'').roxlink; if(!token)return null;return (await db.query('SELECT users.id,username FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=$1 AND expires_at>now()',[hash(token)])).rows[0]||null}
async function session(res,u){const token=randomBytes(32).toString('hex');await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",[hash(token),u.id]);res.setHeader('Set-Cookie',serialize('roxlink',token,{httpOnly:true,sameSite:'strict',secure:origin.startsWith('https:'),path:'/',maxAge:604800}));res.json({id:u.id,username:u.username})}
app.post('/api/register',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||!/^[a-zA-Z0-9_]{3,32}$/.test(username)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)return res.status(400).json({error:'Invalid username or password (12–72 bytes)'});const r=await db.query('INSERT INTO users(username,password_hash) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id,username',[username,await bcrypt.hash(password,12)]);if(!r.rows.length)return res.status(409).json({error:'Username taken'});await session(res,r.rows[0])}));
app.post('/api/login',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)return res.sendStatus(400);const u=(await db.query('SELECT * FROM users WHERE username=$1',[username])).rows[0];if(!u||!await bcrypt.compare(password,u.password_hash))return res.status(401).json({error:'Invalid credentials'});await session(res,u)}));
app.post('/api/logout',route(async(req,res)=>{const token=parse(req.headers.cookie||'').roxlink;if(token)await db.query('DELETE FROM sessions WHERE token=$1',[hash(token)]);res.setHeader('Set-Cookie',serialize('roxlink','',{path:'/',maxAge:0,httpOnly:true,sameSite:'strict'}));res.sendStatus(204)}));
app.get('/api/me',route(async(req,res)=>{const u=await user(req);res.status(u?200:401).json(u)}));
app.use('/api',route(async(req,res,next)=>{req.user=await user(req);if(!req.user)return res.sendStatus(401);next()}));
communityRoutes(app,db,route);
communityAdmin(app,db,route);
socialRoutes(app,db,route);
accountRoutes(app,db,route,req=>hash(parse(req.headers.cookie||'').roxlink||''));
mediaRoutes(app,db,route);
profileImages(app,db,route);
app.get('/api/channels',route(async(req,res)=>res.json((await db.query('SELECT channels.id,channels.name,channels.category_id,communities.name AS community, communities.id AS community_id FROM channels JOIN communities ON communities.id=community_id WHERE communities.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=communities.id AND m.user_id=$1) ORDER BY channels.id',[req.user.id])).rows)));
app.get('/api/channels/:id/messages',route(async(req,res)=>{
const before=/^\d{1,18}$/.test(String(req.query.before))?req.query.before:null;
const q=typeof req.query.q==='string'?req.query.q.slice(0,200):null;
const r=await db.query(`SELECT * FROM (SELECT messages.id,body,username,created_at,edited_at,reply_to,pinned_at,(SELECT json_agg(json_build_object('id',a.id::text,'filename',a.filename,'mime',a.mime)) FROM attachments a WHERE a.message_id=messages.id) AS attachments FROM messages JOIN users ON users.id=user_id WHERE channel_id=$1 AND EXISTS(SELECT 1 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2))) AND NOT EXISTS(SELECT 1 FROM blocks b WHERE b.blocker=$2 AND b.blocked=messages.user_id) AND ($3::bigint IS NULL OR messages.id<$3) AND ($4::text IS NULL OR strpos(lower(body),lower($4))>0) ORDER BY messages.id DESC LIMIT 100) m ORDER BY id`,[req.params.id,req.user.id,before,q]);res.json(r.rows);
}));
const server=createServer(app), wss=new WebSocketServer({noServer:true,maxPayload:8192});
app.get('/api/communities/:id/presence',route(async(req,res)=>{if(!/^\d{1,18}$/.test(req.params.id))return res.sendStatus(400);const r=await db.query("SELECT m.user_id FROM community_members m JOIN community_members viewer ON viewer.community_id=m.community_id AND viewer.user_id=$2 WHERE m.community_id=$1 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.user_id) OR (blocker=m.user_id AND blocked=$2))",[req.params.id,req.user.id]);const allowed=new Set(r.rows.map(x=>String(x.user_id)));const online=new Map();for(const client of wss.clients){if(client.readyState!==WebSocket.OPEN)continue;const u=await user(client.request);if(u&&allowed.has(String(u.id))&&['online','away','dnd'].includes(client.presence))online.set(String(u.id),client.presence)}res.json(Object.fromEntries(online))}));
server.on('upgrade',async(req,socket,head)=>{try{if(req.url!=='/ws'||req.headers.origin!==origin||!await user(req))return socket.destroy();wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))}catch{socket.destroy()}});
wss.on('connection',(ws,req)=>{ws.request=req;let last=0;ws.on('error',()=>{});ws.on('message',async raw=>{try{if(Date.now()-last<500)return;last=Date.now();const u=await user(req);if(!u)return ws.close(1008);const {channelId,body,replyTo,type,visible,presence}=JSON.parse(raw.toString());if(type==='presence'){ws.presence=['online','away','dnd','invisible'].includes(presence)?presence:(visible===true?'online':'invisible');return;}if(type==='typing'){if(!/^\d{1,18}$/.test(String(channelId)))return;const permitted=async(viewer)=> (await db.query('SELECT 1 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members cm WHERE cm.community_id=c.id AND cm.user_id=$2)) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=$3) OR (blocker=$3 AND blocked=$2))',[channelId,viewer,u.id])).rowCount;if(!await permitted(u.id))return;for(const client of wss.clients){if(client===ws||client.readyState!==WebSocket.OPEN)continue;const viewer=await user(client.request);if(viewer&&await permitted(viewer.id))client.send(JSON.stringify({type:'typing',channelId:String(channelId),username:u.username}));}return;}if(!/^\d{1,18}$/.test(String(channelId))||typeof body!=='string'||!body.trim()||body.length>2000)return;const allowed=await db.query('SELECT 1 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2))',[channelId,u.id]);if(!allowed.rowCount)return;const m=(await db.query('INSERT INTO messages(channel_id,user_id,body,reply_to) VALUES($1,$2,$3,(SELECT id FROM messages WHERE id=$4 AND channel_id=$1 AND NOT EXISTS(SELECT 1 FROM blocks WHERE blocker=$2 AND blocked=messages.user_id))) RETURNING id,body,created_at,reply_to',[channelId,u.id,body.trim(),/^\d{1,18}$/.test(String(replyTo))?replyTo:null])).rows[0];for(const client of wss.clients)if(client.readyState===WebSocket.OPEN){const viewer=await user(client.request);if(!viewer)continue;const access=await db.query('SELECT 1 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members cm WHERE cm.community_id=c.id AND cm.user_id=$2)) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=$3) OR (blocker=$3 AND blocked=$2))',[channelId,viewer.id,u.id]);if(access.rowCount)client.send(JSON.stringify({...m,username:u.username,channelId:String(channelId)}))}}catch{ws.send(JSON.stringify({error:'Message rejected'}))}})});
app.use(express.static('dist'));
app.use((err,req,res,next)=>{console.error(err.message);res.status(err.type==='entity.too.large'?413:500).json({error:err.type==='entity.too.large'?'Payload too large':'Server error'})});
const migrationClient=await db.connect();
try {
  await migrationClient.query('SELECT pg_advisory_lock(202602)');
  await migrationClient.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/002.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/003.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/004.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/005.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/006.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/007.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/008.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/009.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/010.sql',import.meta.url),'utf8'));
  console.log('Database initialized');
} catch(err) {
  await migrationClient.query('ROLLBACK').catch(()=>{});
  throw err;
} finally {
  await migrationClient.query('SELECT pg_advisory_unlock(202602)').catch(()=>{});
  migrationClient.release();
}
server.listen(Number(process.env.PORT||3000),'0.0.0.0');
