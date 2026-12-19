import test from 'node:test';
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import express from 'express';
import {WebSocket} from 'ws';
import {initializeDatabase} from '../apps/server/database.js';
import {groupRoutes} from '../apps/server/groups.js';
import {createRealtime} from '../apps/server/realtime.js';
test('Group persistence, authorization, WebSocket and receipts',{skip:!process.env.TEST_DATABASE_URL,timeout:30000},async()=>{
 const db=new Pool({connectionString:process.env.TEST_DATABASE_URL});
 const app=express();app.use(express.json());
 const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
 const user=async req=>{const id=req.headers['x-test-user'];return id?{id}:null};
 app.use(route(async(req,res,next)=>{req.user=await user(req);if(!req.user)return res.sendStatus(401);next()}));
 let server,ws;const ids=[];
 try{
 await initializeDatabase(db);
 for(const name of ['alice','bob','eve']){const r=await db.query('INSERT INTO users(username,password_hash) VALUES($1,$2) RETURNING id',[name+'_'+Date.now(),'test']);ids.push(r.rows[0].id)}
 const [a,b,e]=ids;await db.query('INSERT INTO friendships(sender,recipient,accepted) VALUES($1,$2,true)',[a,b]);
 groupRoutes(app,db,route);server=createRealtime({app,db,route,user,origin:'http://localhost'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const call=(id,path,body)=>fetch(url+'/api'+path,{headers:{'x-test-user':id,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 ws=new WebSocket(url.replace('http','ws')+'/ws',{origin:'http://localhost',headers:{'x-test-user':b}});
 await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)});
 const event=new Promise(resolve=>ws.once('message',raw=>resolve(JSON.parse(raw.toString()))));
 const g=(await (await call(a,'/groups',{name:'Integration group'})).json()).group_id;
 assert.ok(g);
 assert.equal((await call(a,'/groups/'+g+'/invite',{userId:b})).status,204);
 assert.equal((await call(e,'/groups/'+g+'/messages')).status,403);
 assert.equal((await call(e,'/groups/'+g+'/messages',{body:'denied'})).status,403);
 assert.equal((await call(b,'/groups/'+g+'/rename',{name:'denied'})).status,403);
 const sent=await call(a,'/groups/'+g+'/messages',{body:'hello group'});assert.equal(sent.status,201);const msg=await sent.json();
 const ev=await event;assert.equal(ev.type,'group-message');assert.equal(ev.messageId,msg.id);
 assert.equal((await call(b,'/groups/'+g+'/receipt',{messageId:msg.id,read:false})).status,204);
 let history=await (await call(a,'/groups/'+g+'/messages')).json();assert.equal(history[0].receipts.length,1);assert.equal(history[0].receipts[0].read_at,null);
 assert.equal((await call(b,'/groups/'+g+'/read',{messageId:msg.id})).status,204);
 history=await (await call(a,'/groups/'+g+'/messages')).json();assert.ok(history[0].receipts[0].read_at);
 assert.equal((await call(a,'/groups/'+g+'/remove',{userId:b})).status,204);
 assert.equal((await call(b,'/groups/'+g+'/messages')).status,403);
 }finally{ws?.terminate();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(ids.length)await db.query('DELETE FROM users WHERE id=ANY($1::bigint[])',[ids]);await db.end()}
});
