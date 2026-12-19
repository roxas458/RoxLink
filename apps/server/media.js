import express from 'express';
const valid=v=>/^\d{1,18}$/.test(String(v));
export function mediaRoutes(app,db,route){
const last=new Map();
app.post('/api/media/:channel',express.raw({type:'application/octet-stream',limit:'2mb'}),route(async(req,res)=>{
if(!valid(req.params.channel)||!Buffer.isBuffer(req.body)||!req.body.length)return res.sendStatus(400);
const now=Date.now();if(now-(last.get(req.user.id)||0)<10000)return res.sendStatus(429);last.set(req.user.id,now);if(last.size>10000)for(const [k,v] of last)if(now-v>60000)last.delete(k);
const data=req.body;let mime;
if(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';
else if(data[0]===255&&data[1]===216&&data[2]===255)mime='image/jpeg';
else if(data.subarray(0,5).toString()==='%PDF-')mime='application/pdf';
else if(data.subarray(4,8).toString()==='ftyp')mime='video/mp4';
else return res.sendStatus(415);
const filename=String(req.headers['x-filename']||'attachment').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'attachment';
const r=await db.query("WITH m AS (INSERT INTO messages(channel_id,user_id,body) SELECT ch.id,$2,$3 FROM channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members cm WHERE cm.community_id=c.id AND cm.user_id=$2)) RETURNING id) INSERT INTO attachments(message_id,filename,mime,data) SELECT id,$3,$4,$5 FROM m RETURNING id,message_id,filename,mime",[req.params.channel,req.user.id,filename,mime,data]);if(!r.rowCount)return res.sendStatus(403);res.status(201).json(r.rows[0]);
}));
app.get('/api/media/:id',route(async(req,res)=>{if(!valid(req.params.id))return res.sendStatus(400);const r=(await db.query("SELECT a.filename,a.mime,a.data FROM attachments a JOIN messages m ON m.id=a.message_id JOIN channels ch ON ch.id=m.channel_id JOIN communities c ON c.id=ch.community_id WHERE a.id=$1 AND (c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members cm WHERE cm.community_id=c.id AND cm.user_id=$2)) AND NOT EXISTS(SELECT 1 FROM blocks WHERE blocker=$2 AND blocked=m.user_id)",[req.params.id,req.user.id])).rows[0];if(!r)return res.sendStatus(404);res.set({'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; sandbox"});if(r.mime==='application/pdf')res.attachment(r.filename);res.type(r.mime).send(r.data)}));
}
