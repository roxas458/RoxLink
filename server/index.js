import express from 'express';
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
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
async function user(req){const token=parse(req.headers.cookie||'').roxlink; if(!token)return null;return (await db.query('SELECT users.id,username FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=$1 AND expires_at>now()',[hash(token)])).rows[0]||null}
async function session(res,u){const token=randomBytes(32).toString('hex');await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",[hash(token),u.id]);res.setHeader('Set-Cookie',serialize('roxlink',token,{httpOnly:true,sameSite:'strict',secure:origin.startsWith('https:'),path:'/',maxAge:604800}));res.json({id:u.id,username:u.username})}
app.post('/api/register',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||!/^[a-zA-Z0-9_]{3,32}$/.test(username)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)return res.status(400).json({error:'Invalid username or password (12–72 bytes)'});const r=await db.query('INSERT INTO users(username,password_hash) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id,username',[username,await bcrypt.hash(password,12)]);if(!r.rows.length)return res.status(409).json({error:'Username taken'});await session(res,r.rows[0])}));
app.post('/api/login',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)return res.sendStatus(400);const u=(await db.query('SELECT * FROM users WHERE username=$1',[username])).rows[0];if(!u||!await bcrypt.compare(password,u.password_hash))return res.status(401).json({error:'Invalid credentials'});await session(res,u)}));
app.post('/api/logout',route(async(req,res)=>{const token=parse(req.headers.cookie||'').roxlink;if(token)await db.query('DELETE FROM sessions WHERE token=$1',[hash(token)]);res.setHeader('Set-Cookie',serialize('roxlink','',{path:'/',maxAge:0,httpOnly:true,sameSite:'strict'}));res.sendStatus(204)}));
app.get('/api/me',route(async(req,res)=>{const u=await user(req);res.status(u?200:401).json(u)}));
app.use('/api',route(async(req,res,next)=>{req.user=await user(req);if(!req.user)return res.sendStatus(401);next()}));
app.get('/api/channels',route(async(req,res)=>res.json((await db.query('SELECT channels.id,channels.name,communities.name AS community FROM channels JOIN communities ON communities.id=community_id ORDER BY channels.id')).rows)));
app.get('/api/channels/:id/messages',route(async(req,res)=>res.json((await db.query('SELECT * FROM (SELECT messages.id,body,username,created_at FROM messages JOIN users ON users.id=user_id WHERE channel_id=$1 ORDER BY messages.id DESC LIMIT 100) m ORDER BY id',[req.params.id])).rows)));
const server=createServer(app), wss=new WebSocketServer({noServer:true,maxPayload:8192});
server.on('upgrade',async(req,socket,head)=>{try{if(req.url!=='/ws'||req.headers.origin!==origin||!await user(req))return socket.destroy();wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))}catch{socket.destroy()}});
wss.on('connection',(ws,req)=>{let last=0;ws.on('error',()=>{});ws.on('message',async raw=>{try{if(Date.now()-last<500)return;last=Date.now();const u=await user(req);if(!u)return ws.close(1008);const {channelId,body}=JSON.parse(raw.toString());if(!/^\d+$/.test(String(channelId))||typeof body!=='string'||!body.trim()||body.length>2000)return;const m=(await db.query('INSERT INTO messages(channel_id,user_id,body) VALUES($1,$2,$3) RETURNING id,body,created_at',[channelId,u.id,body.trim()])).rows[0];for(const client of wss.clients)if(client.readyState===WebSocket.OPEN)client.send(JSON.stringify({...m,username:u.username,channelId:String(channelId)}))}catch{ws.send(JSON.stringify({error:'Message rejected'}))}})});
app.use(express.static('dist'));
app.use((err,req,res,next)=>{console.error(err.message);res.status(500).json({error:'Server error'})});
server.listen(Number(process.env.PORT||3000));
