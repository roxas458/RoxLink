export function channelRoutes(app,db,route){
app.get('/api/channels',route(async(req,res)=>res.json((await db.query('SELECT channels.id,channels.name,channels.category_id,communities.name AS community, communities.id AS community_id FROM channels JOIN communities ON communities.id=community_id WHERE communities.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=communities.id AND m.user_id=$1) ORDER BY channels.id',[req.user.id])).rows)));
app.get('/api/channels/:id/messages',route(async(req,res)=>{
const before=/^\d{1,18}$/.test(String(req.query.before))?req.query.before:null;
const q=typeof req.query.q==='string'?req.query.q.slice(0,200):null;
const r=await db.query(`SELECT * FROM (SELECT messages.id,body,username,created_at,edited_at,reply_to,pinned_at,(SELECT json_agg(json_build_object('id',a.id::text,'filename',a.filename,'mime',a.mime)) FROM attachments a WHERE a.message_id=messages.id) AS attachments FROM messages JOIN users ON users.id=user_id WHERE channel_id=$1 AND EXISTS(SELECT 1 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2))) AND NOT EXISTS(SELECT 1 FROM blocks b WHERE b.blocker=$2 AND b.blocked=messages.user_id) AND ($3::bigint IS NULL OR messages.id<$3) AND ($4::text IS NULL OR strpos(lower(body),lower($4))>0) ORDER BY messages.id DESC LIMIT 100) m ORDER BY id`,[req.params.id,req.user.id,before,q]);res.json(r.rows);
}));
}
