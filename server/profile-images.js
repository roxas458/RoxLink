import express from 'express';
export function profileImages(app,db,route){
app.post('/api/profile/image/:kind',express.raw({type:'application/octet-stream',limit:'512kb'}),route(async(req,res)=>{
const {kind}=req.params;const data=req.body;
if(!['avatar','banner'].includes(kind)||!Buffer.isBuffer(data)||data.length<4||data[0]!==255||data[1]!==216||data[data.length-2]!==255||data[data.length-1]!==217)return res.sendStatus(400);
await db.query('INSERT INTO profile_images(user_id,kind,data) VALUES($1,$2,$3) ON CONFLICT(user_id,kind) DO UPDATE SET data=excluded.data',[req.user.id,kind,data]);res.sendStatus(204)}));
app.get('/api/profile/image/:kind',route(async(req,res)=>{const r=await db.query('SELECT data FROM profile_images WHERE user_id=$1 AND kind=$2',[req.user.id,req.params.kind]);if(!r.rows.length)return res.sendStatus(404);res.set({'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}).send(r.rows[0].data)}));
app.post('/api/profile/image/:kind/remove',route(async(req,res)=>{await db.query('DELETE FROM profile_images WHERE user_id=$1 AND kind=$2',[req.user.id,req.params.kind]);res.sendStatus(204)}));
}
