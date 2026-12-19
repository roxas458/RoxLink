import bcrypt from 'bcryptjs';
import {randomBytes,createHash} from 'node:crypto';
import {parse,serialize} from 'cookie';
const hash=t=>createHash('sha256').update(t).digest('hex');
export function registerAuth({app,db,route,origin}){
async function user(req){const token=parse(req.headers.cookie||'').roxlink; if(!token)return null;return (await db.query('SELECT users.id,username FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=$1 AND expires_at>now()',[hash(token)])).rows[0]||null}
async function session(res,u){const token=randomBytes(32).toString('hex');await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",[hash(token),u.id]);res.setHeader('Set-Cookie',serialize('roxlink',token,{httpOnly:true,sameSite:'strict',secure:origin.startsWith('https:'),path:'/',maxAge:604800}));res.json({id:u.id,username:u.username})}
app.post('/api/register',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||!/^[a-zA-Z0-9_]{3,32}$/.test(username)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)return res.status(400).json({error:'Invalid username or password (12–72 bytes)'});const r=await db.query('INSERT INTO users(username,password_hash) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id,username',[username,await bcrypt.hash(password,12)]);if(!r.rows.length)return res.status(409).json({error:'Username taken'});await session(res,r.rows[0])}));
app.post('/api/login',route(async(req,res)=>{const {username,password}=req.body;if(typeof username!=='string'||typeof password!=='string'||Buffer.byteLength(password)>72)return res.sendStatus(400);const u=(await db.query('SELECT * FROM users WHERE username=$1',[username])).rows[0];if(!u||!await bcrypt.compare(password,u.password_hash))return res.status(401).json({error:'Invalid credentials'});await session(res,u)}));
app.post('/api/logout',route(async(req,res)=>{const token=parse(req.headers.cookie||'').roxlink;if(token)await db.query('DELETE FROM sessions WHERE token=$1',[hash(token)]);res.setHeader('Set-Cookie',serialize('roxlink','',{path:'/',maxAge:0,httpOnly:true,sameSite:'strict'}));res.sendStatus(204)}));
app.get('/api/me',route(async(req,res)=>{const u=await user(req);res.status(u?200:401).json(u)}));
app.use('/api',route(async(req,res,next)=>{req.user=await user(req);if(!req.user)return res.sendStatus(401);next()}));
return {user,sessionHash:req=>hash(parse(req.headers.cookie||'').roxlink||'')};
}
