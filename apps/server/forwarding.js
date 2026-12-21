import {validId} from './permissions.js';
import {dmAccess,events} from './events.js';
export function forwardingRoutes(app,db,route){
app.post('/api/conversations/forward',route(async(req,res)=>{
const {sourceKind,sourceId,messageId,targetKind,targetId}=req.body,u=req.user.id;
if(!['dm','group'].includes(sourceKind)||!['dm','group'].includes(targetKind)||![sourceId,messageId,targetId].every(validId))return res.sendStatus(400);
const source=sourceKind==='dm'?'direct_messages':'group_chat_messages';
const access=sourceKind==='dm'?'((m.sender=$1 AND m.recipient=$2) OR (m.sender=$2 AND m.recipient=$1)) AND '+dmAccess:'m.group_id=$1 AND EXISTS(SELECT 1 FROM group_chat_members WHERE group_id=$1 AND user_id=$2) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=m.sender) OR (blocked=$2 AND blocker=m.sender))';
const dest=targetKind==='dm'?'INSERT INTO direct_messages(sender,recipient,body) SELECT $2,$4,body FROM original WHERE EXISTS(SELECT 1 FROM friendships WHERE accepted AND ((sender=$2 AND recipient=$4) OR (sender=$4 AND recipient=$2))) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=$4) OR (blocked=$2 AND blocker=$4))':'INSERT INTO group_chat_messages(group_id,sender,body) SELECT $4,$2,body FROM original WHERE EXISTS(SELECT 1 FROM group_chat_members WHERE group_id=$4 AND user_id=$2)';
const r=await db.query('WITH original AS (SELECT m.body FROM '+source+' m WHERE m.id=$3 AND '+access+' AND NOT EXISTS(SELECT 1 FROM conversation_media WHERE '+(sourceKind==='dm'?'dm_id':'group_message_id')+'=m.id)) '+dest+' RETURNING *',[sourceId,u,messageId,targetId]);
if(!r.rowCount)return res.sendStatus(403);events.emit(targetKind==='dm'?'dm':'group-message',r.rows[0]);res.status(201).json(r.rows[0]);
}));
}
