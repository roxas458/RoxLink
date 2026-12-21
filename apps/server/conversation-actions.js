import {validId} from './permissions.js';
import {dmAccess,events} from './events.js';
export function conversationActions(app,db,route){
for(const kind of ['dm','group']){
const dm=kind==='dm',table=dm?'direct_messages':'group_chat_messages',fk=dm?'dm_id':'group_message_id';
const access=dm?'((m.sender=$1 AND m.recipient=$2) OR (m.sender=$2 AND m.recipient=$1)) AND '+dmAccess:'m.group_id=$1 AND EXISTS(SELECT 1 FROM group_chat_members WHERE group_id=$1 AND user_id=$2) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.sender) OR (blocked=$2 AND blocker=m.sender))';
const prefix='/api/conversation-actions/'+kind+'/:id';
app.get(prefix+'/search',route(async(req,res)=>{
const q=req.query.q;if(!validId(req.params.id)||typeof q!=='string'||q.trim().length<2||q.length>100)return res.sendStatus(400);
res.json((await db.query('SELECT m.id,m.sender,m.body,m.created_at FROM '+table+' m WHERE '+access+' AND strpos(lower(m.body),lower($3))>0 ORDER BY m.id DESC LIMIT 50',[req.params.id,req.user.id,q.trim()])).rows);
}));
app.get(prefix+'/details',route(async(req,res)=>{
if(!validId(req.params.id))return res.sendStatus(400);
res.json((await db.query("SELECT m.id,m.reply_to,m.pinned_at,(SELECT p.body FROM "+table+" p WHERE p.id=m.reply_to AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=p.sender) OR (blocked=$2 AND blocker=p.sender))) AS quote, (SELECT COALESCE(json_agg(x),'[]'::json) FROM (SELECT emoji,count(*)::int AS count,bool_or(user_id=$2) AS mine FROM conversation_reactions WHERE "+fk+"=m.id GROUP BY emoji) x) AS reactions FROM "+table+" m WHERE "+access+" ORDER BY m.id DESC LIMIT 100",[req.params.id,req.user.id])).rows);
}));
app.post(prefix+'/pin',route(async(req,res)=>{
const {messageId,pinned}=req.body;if(!validId(req.params.id)||!validId(messageId)||typeof pinned!=='boolean')return res.sendStatus(400);
const r=await db.query('UPDATE '+table+' m SET pinned_at=CASE WHEN $4::boolean THEN now() ELSE NULL END WHERE '+access+' AND m.id=$3'+(dm?'':' AND EXISTS(SELECT 1 FROM group_chats WHERE id=$1 AND owner_id=$2)'),[req.params.id,req.user.id,messageId,pinned]);res.sendStatus(r.rowCount?204:403);
}));
app.post(prefix+'/react',route(async(req,res)=>{
const {messageId,emoji,remove}=req.body;if(!validId(req.params.id)||!validId(messageId)||!['👍','❤️','😂','🎉','😮'].includes(emoji)||typeof remove!=='boolean')return res.sendStatus(400);
await db.query(remove?'DELETE FROM conversation_reactions r USING '+table+' m WHERE r.'+fk+'=m.id AND r.user_id=$2 AND r.emoji=$4 AND m.id=$3 AND '+access:'INSERT INTO conversation_reactions('+fk+',user_id,emoji) SELECT m.id,$2,$4 FROM '+table+' m WHERE m.id=$3 AND '+access+' ON CONFLICT DO NOTHING',[req.params.id,req.user.id,messageId,emoji]);res.sendStatus(204);
}));
}
}
