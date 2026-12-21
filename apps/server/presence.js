import {dmAccess} from './events.js';
export function presenceRoutes(app,db,route){
app.get('/api/presence/preferences',route(async(req,res)=>res.json((await db.query('SELECT share_presence FROM users WHERE id=$1',[req.user.id])).rows[0])));
app.post('/api/presence/preferences',route(async(req,res)=>{
if(typeof req.body.share_presence!=='boolean')return res.sendStatus(400);
await db.query('UPDATE users SET share_presence=$2 WHERE id=$1',[req.user.id,req.body.share_presence]);res.sendStatus(204);
}));
app.post('/api/presence/heartbeat',route(async(req,res)=>{
await db.query("UPDATE users SET last_active_at=now() WHERE id=$1 AND share_presence AND (last_active_at IS NULL OR last_active_at<now()-interval '25 seconds')",[req.user.id]);res.sendStatus(204);
}));
app.get('/api/presence/friends',route(async(req,res)=>{
res.set('Cache-Control','private, no-store');
res.json((await db.query("SELECT u.id,u.last_active_at,(u.last_active_at>now()-interval '90 seconds') AS online FROM users u JOIN friendships f ON f.accepted AND ((f.sender=$1 AND f.recipient=u.id) OR (f.recipient=$1 AND f.sender=u.id)) WHERE u.share_presence AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=u.id) OR (blocked=$1 AND blocker=u.id))",[req.user.id])).rows);
}));
}
