import test from 'node:test';
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import express from 'express';
import {WebSocket} from 'ws';
import {initializeDatabase} from '../apps/server/database.js';
import {socialRoutes} from '../apps/server/social.js';
import {createRealtime} from '../apps/server/realtime.js';
test('DM persistence, authorization, WebSocket and receipts',{skip:!process.env.TEST_DATABASE_URL,timeout:30000},async()=>{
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
 socialRoutes(app,db,route);server=createRealtime({app,db,route,user,origin:'http://localhost'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const call=(id,path,body)=>fetch(url+'/api'+path,{headers:{'x-test-user':id,'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
 ws=new WebSocket(url.replace('http','ws')+'/ws',{origin:'http://localhost',headers:{'x-test-user':b}});
 await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)});
 const event=new Promise(resolve=>ws.once('message',raw=>resolve(JSON.parse(raw.toString()))));
 assert.equal((await call(e,'/dm/'+b,{body:'denied'})).status,403);
 assert.equal((await call(a,'/dm/'+b,{body:'hello'})).status,201);
 const msg=(await event).message;assert.equal(msg.body,'hello');
 assert.equal((await call(b,'/dm/'+a+'/receipt',{messageId:msg.id,read:false})).status,204);
 let history=await (await call(a,'/dm/'+b)).json();assert.ok(history[0].delivered_at);assert.equal(history[0].read_at,null);
 assert.equal((await call(b,'/dm/'+a+'/receipt',{messageId:msg.id,read:true})).status,204);
 assert.equal((await call(b,'/dm/'+a+'/edit',{messageId:msg.id,body:'forged'})).status,403);
 assert.equal((await call(a,'/dm/'+b+'/edit',{messageId:msg.id,body:'edited'})).status,204);
 history=await (await call(a,'/dm/'+b)).json();assert.equal(history[0].body,'edited');assert.ok(history[0].read_at);
 assert.equal((await call(a,'/dm/'+b+'/delete',{messageId:msg.id})).status,204);
 assert.deepEqual(await (await call(b,'/dm/'+a)).json(),[]);
 }finally{ws?.terminate();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(ids.length)await db.query('DELETE FROM users WHERE id=ANY($1::bigint[])',[ids]);await db.end()}
});
