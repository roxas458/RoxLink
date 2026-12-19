import {groupRoutes} from './groups.js';
import {discoveryRoutes} from './discovery.js';
import {fileURLToPath} from 'node:url';
import {channelRoutes} from './channels.js';
import {communityAdmin} from './community-admin.js';
import {profileImages} from './profile-images.js';
import {accountRoutes} from './account.js';
import {mediaRoutes} from './media.js';
import {socialRoutes} from './social.js';
import {communityRoutes} from './community.js';
import express from 'express';
import {initializeDatabase} from './database.js';
import pg from 'pg';
import {registerAuth} from './auth.js';

import {createRealtime} from './realtime.js';


const app=express(), db=new pg.Pool({connectionString:process.env.DATABASE_URL});
const origin=process.env.APP_ORIGIN || 'http://localhost:5173';
app.use(express.json({limit:'16kb'}));
app.use('/api',(req,res,next)=>{if(req.method!=='GET' && req.headers.origin!==origin)return res.sendStatus(403);next()});
const route=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const {user,sessionHash}=registerAuth({app,db,route,origin});
communityRoutes(app,db,route);
communityAdmin(app,db,route);
socialRoutes(app,db,route);
discoveryRoutes(app,db,route);
groupRoutes(app,db,route);
accountRoutes(app,db,route,sessionHash);
mediaRoutes(app,db,route);
profileImages(app,db,route);
channelRoutes(app,db,route);
const server=createRealtime({app,db,route,user,origin});
app.use(express.static(fileURLToPath(new URL('../web/dist/',import.meta.url))));
app.use((err,req,res,next)=>{console.error(err.message);res.status(err.type==='entity.too.large'?413:500).json({error:err.type==='entity.too.large'?'Payload too large':'Server error'})});
await initializeDatabase(db);
server.listen(Number(process.env.PORT||3000),'0.0.0.0');
