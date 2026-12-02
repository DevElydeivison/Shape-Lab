/** Sprint 3.3 — HTTP + PostgreSQL integration tests. Run ONLY against a disposable test DB. */
import 'dotenv/config';
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {randomUUID} from 'node:crypto';
import type {Server} from 'node:http';
import {app, db} from '../src/server.js';

const url=process.env.TEST_DATABASE_URL;
const enabled=Boolean(url && process.env.DATABASE_URL===url && process.env.RUN_INTEGRATION_TESTS==='1');
let server:Server;
let base='';
const users:string[]=[];
const date='2026-11-30';
async function request(path:string,opts:{method?:string;body?:unknown;cookie?:string}={}){
 const response=await fetch(base+path,{method:opts.method??'GET',headers:{...(opts.body!==undefined?{'content-type':'application/json'}:{}),...(opts.cookie?{cookie:opts.cookie}:{})},body:opts.body!==undefined?JSON.stringify(opts.body):undefined,redirect:'manual'});
 const raw=await response.text();return {status:response.status,data:raw?JSON.parse(raw):null,cookie:response.headers.get('set-cookie')?.split(';')[0]??''};
}
async function register(){
 const email=`s33-${randomUUID()}@example.test`;users.push(email);
 const r=await request('/api/v1/auth/register',{method:'POST',body:{name:'Teste de integração',email,password:'IntegrationPassword123!'}});
 assert.equal(r.status,201,JSON.stringify(r.data));assert.ok(r.cookie);return r.cookie;
}
const day={waterMl:2500,meals:[0,1],workouts:{squat:true},loads:{squat:'40'},sleepStart:'22:00',sleepEnd:'06:00',sleepSaved:true};

before(async()=>{if(!enabled)return;server=app.listen(0);await new Promise<void>(resolve=>server.once('listening',resolve));const address=server.address();if(!address||typeof address==='string')throw Error('Sem porta');base=`http://127.0.0.1:${address.port}`;await db.$queryRaw`SELECT 1`;});
after(async()=>{if(server)await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));if(enabled){await db.user.deleteMany({where:{email:{in:users}}});await db.$disconnect();}});

test('auth, CRUD and user isolation for notes, daily records, weights and photos', {skip:!enabled},async()=>{
 const a=await register(),b=await register();
 assert.equal((await request('/api/v1/notes')).status,401);
 const note=await request('/api/v1/notes',{method:'POST',cookie:a,body:{title:'Private',body:'Only A',category:'Geral'}});
 assert.equal(note.status,201);const id=note.data.item.id;
 assert.equal((await request('/api/v1/notes',{cookie:b})).data.items.length,0);
 assert.equal((await request(`/api/v1/notes/${id}`,{method:'PATCH',cookie:b,body:{title:'Intrusion'}})).status,404);
 assert.equal((await request(`/api/v1/notes/${id}`,{method:'DELETE',cookie:b})).status,404);
 assert.equal((await request(`/api/v1/notes/${id}`,{method:'PATCH',cookie:a,body:{pinned:true}})).data.item.pinned,true);
 assert.equal((await request(`/api/v1/daily-records/${date}`,{method:'PUT',cookie:a,body:day})).status,200);
 assert.equal((await request(`/api/v1/daily-records/${date}`,{cookie:b})).data.item,null);
 const weight=await request('/api/v1/weight-logs',{method:'POST',cookie:a,body:{weightKg:56.35}});
 assert.equal(weight.status,201);
 assert.equal((await request('/api/v1/weight-logs',{cookie:b})).data.items.length,0);
 assert.equal((await request(`/api/v1/weight-logs/${weight.data.item.id}`,{method:'DELETE',cookie:b})).status,404);
 const jpeg='data:image/jpeg;base64,/9j/2Q==';
 const photo=await request('/api/v1/photos',{method:'POST',cookie:a,body:{date,weightKg:56.35,note:'Test',imageData:jpeg}});
 assert.equal(photo.status,201,JSON.stringify(photo.data));
 const photoId=photo.data.item.id;
 assert.equal((await request('/api/v1/photos',{cookie:b})).data.items.length,0);
 assert.equal((await request(`/api/v1/photos/${photoId}/image`,{cookie:b})).status,404);
 assert.equal((await request(`/api/v1/photos/${photoId}`,{method:'DELETE',cookie:b})).status,404);
 assert.equal((await request(`/api/v1/photos/${photoId}`,{method:'DELETE',cookie:a})).status,204);
 assert.equal((await request(`/api/v1/notes/${id}`,{method:'DELETE',cookie:a})).status,204);
});

test('migration rejects nonempty account and invalid payload without partial writes', {skip:!enabled},async()=>{
 const cookie=await register();
 const prefs={waterGoal:2500,sleepGoal:8,startWeight:50,goalWeight:70};
 const payload={version:1,preferences:prefs,days:[{date,...day}],weights:[{date,value:56.35}],notes:[],photos:[]};
 const bad=await request('/api/v1/migration/fitness',{method:'POST',cookie,body:{...payload,days:[{date:'invalid',...day}]}});
 assert.equal(bad.status,400);
 assert.equal((await request('/api/v1/daily-records/'+date,{cookie})).data.item,null);
 const ok=await request('/api/v1/migration/fitness',{method:'POST',cookie,body:payload});
 assert.equal(ok.status,201,JSON.stringify(ok.data));
 assert.equal((await request('/api/v1/migration/fitness',{method:'POST',cookie,body:payload})).status,409);
 assert.equal((await request('/api/v1/daily-records/'+date,{cookie})).data.item.waterMl,2500);
});
