import {validId} from './permissions.js';
export function discoveryRoutes(app,db,route){
app.get('/api/discovery',route(async(req,res)=>{
const q=typeof req.query.q==='string'?req.query.q.trim():'';
if(q.length<2||q.length>48)return res.sendStatus(400);
const [users,communities]=await Promise.all([
db.query("SELECT id,username,display_name,activity_text FROM users u WHERE discoverable AND id<>$1 AND strpos(lower(username),lower($2))>0 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=u.id) OR (blocked=$1 AND blocker=u.id)) ORDER BY username LIMIT 30",[req.user.id,q]),
db.query("SELECT id,name,description FROM communities WHERE discoverable AND strpos(lower(name),lower($1))>0 ORDER BY name LIMIT 30",[q])]);
res.json({users:users.rows,communities:communities.rows});
}));
app.get('/api/social/preferences',route(async(req,res)=>res.json((await db.query('SELECT discoverable,activity_text FROM users WHERE id=$1',[req.user.id])).rows[0])));
app.post('/api/social/preferences',route(async(req,res)=>{
const {discoverable,activityText}=req.body;
if(typeof discoverable!=='boolean'||typeof activityText!=='string'||activityText.length>80)return res.sendStatus(400);
await db.query('UPDATE users SET discoverable=$2,activity_text=$3 WHERE id=$1',[req.user.id,discoverable,activityText.trim()]);res.sendStatus(204);
}));
app.post('/api/communities/:id/discovery',route(async(req,res)=>{
if(!validId(req.params.id)||typeof req.body.discoverable!=='boolean')return res.sendStatus(400);
const r=await db.query('UPDATE communities SET discoverable=$3 WHERE id=$1 AND owner_id=$2',[req.params.id,req.user.id,req.body.discoverable]);res.sendStatus(r.rowCount?204:403);
}));
app.get('/api/social/notifications',route(async(req,res)=>{
const [dm,friends,groups]=await Promise.all([
db.query("SELECT u.id,u.username,count(*)::int AS count FROM direct_messages d JOIN users u ON u.id=d.sender WHERE d.recipient=$1 AND d.read_at IS NULL AND EXISTS(SELECT 1 FROM friendships f WHERE f.accepted AND ((f.sender=$1 AND f.recipient=u.id) OR (f.recipient=$1 AND f.sender=u.id))) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=u.id) OR (blocked=$1 AND blocker=u.id)) GROUP BY u.id,u.username ORDER BY count DESC LIMIT 50",[req.user.id]),
db.query("SELECT u.id,u.username FROM friendships f JOIN users u ON u.id=f.sender WHERE f.recipient=$1 AND NOT f.accepted AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=u.id) OR (blocked=$1 AND blocker=u.id)) LIMIT 50",[req.user.id]),
db.query('SELECT g.id,g.name,count(*)::int AS count FROM group_chats g JOIN group_chat_members gm ON gm.group_id=g.id AND gm.user_id=$1 JOIN group_chat_messages m ON m.group_id=g.id WHERE m.sender<>$1 AND NOT EXISTS(SELECT 1 FROM group_message_receipts r WHERE r.message_id=m.id AND r.user_id=$1 AND r.read_at IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$1 AND blocked=m.sender) OR (blocked=$1 AND blocker=m.sender)) GROUP BY g.id,g.name LIMIT 50',[req.user.id])]);
res.json({messages:dm.rows,requests:friends.rows,groups:groups.rows});
}));
}
