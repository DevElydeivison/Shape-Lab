import 'dotenv/config';
import express, {type Request, type Response, type NextFunction} from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {rateLimit} from 'express-rate-limit';
import {PrismaClient} from '@prisma/client';
import argon2 from 'argon2';
import {randomBytes,createHash,randomUUID} from 'node:crypto';
import {z,ZodError} from 'zod';
import {allowedOrigins,isAllowedMutation,validateProductionConfig} from './security.js';
import {savePrivatePhoto,readPrivatePhoto,deletePrivatePhoto,isPrivatePhoto} from './photoStorage.js';
const configIssues=validateProductionConfig(process.env);
if(configIssues.length)throw new Error('Configuração insegura: '+configIssues.join('; '));
const db=new PrismaClient();
const app=express();
app.disable('x-powered-by');
// Correlation ID: useful for support without logging personal fitness data.
app.use((req,res,next)=>{const id=randomUUID();res.setHeader('X-Request-ID',id);res.locals.requestId=id;next();});
if(process.env.TRUST_PROXY==='1')app.set('trust proxy',1);
const webOrigins=allowedOrigins(process.env.WEB_ORIGIN||'http://localhost:5173');
app.use((req,res,next)=>{
 if(!isAllowedMutation(req.method,req.get('origin'),req.get('referer'),webOrigins)){res.status(403).json({error:'Origem não permitida'});return;}
 next();
});
app.use(helmet());
app.use(cors({origin:(origin,callback)=>callback(null,!origin||webOrigins.has(origin)),credentials:true}));
app.use(express.json({limit:'5mb'}));
app.use(cookieParser());
const production=process.env.NODE_ENV==='production';
const cookieName=production?'__Host-shapelab_session':'shapelab_session';
const cookieOptions={httpOnly:true,secure:production,sameSite:'lax' as const,path:'/'};
const authLimit=rateLimit({windowMs:15*60*1000,limit:15,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Muitas tentativas. Tente novamente mais tarde.'}});
const credentials=z.object({email:z.string().email().max(254).transform(v=>v.toLowerCase().trim()),password:z.string().min(10).max(128)});
const registration=credentials.extend({name:z.string().trim().min(2).max(80)});
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const publicUser=(u:{id:string;name:string;email:string})=>({id:u.id,name:u.name,email:u.email});
async function startSession(res:Response,userId:string){
 const token=randomBytes(32).toString('base64url');
 await db.session.create({data:{userId,tokenHash:hash(token),expiresAt:new Date(Date.now()+7*86400000)}});
 res.cookie(cookieName,token,{...cookieOptions,maxAge:7*86400000});
}
type AuthRequest=Request & {userId?:string};
async function requireAuth(req:AuthRequest,res:Response,next:NextFunction){
 try{
  const token=req.cookies?.[cookieName];
  if(typeof token!=='string') {res.status(401).json({error:'Não autenticado'});return;}
  const session=await db.session.findUnique({where:{tokenHash:hash(token)}});
  if(!session||session.expiresAt<=new Date()){res.status(401).json({error:'Sessão expirada'});return;}
  req.userId=session.userId;next();
 }catch(e){next(e)}
}
app.get('/api/v1/health',(_req,res)=>res.json({status:'ok'}));
app.get('/api/v1/ready',async(_req,res)=>{try{await db.$queryRaw`SELECT 1`;res.json({status:'ready'});}catch{res.status(503).json({status:'unavailable'});}});
app.post('/api/v1/auth/register',authLimit,async(req,res,next)=>{
 try{
  const data=registration.parse(req.body);
  const exists=await db.user.findUnique({where:{email:data.email}});
  if(exists){res.status(409).json({error:'E-mail já cadastrado'});return;}
  const user=await db.user.create({data:{name:data.name,email:data.email,passwordHash:await argon2.hash(data.password,{type:argon2.argon2id})}});
  await startSession(res,user.id);res.status(201).json({user:publicUser(user)});
 }catch(e){next(e)}
});
app.post('/api/v1/auth/login',authLimit,async(req,res,next)=>{
 try{
  const data=credentials.parse(req.body);
  const user=await db.user.findUnique({where:{email:data.email}});
  if(!user||!(await argon2.verify(user.passwordHash,data.password))){res.status(401).json({error:'Credenciais inválidas'});return;}
  await startSession(res,user.id);res.json({user:publicUser(user)});
 }catch(e){next(e)}
});
app.post('/api/v1/auth/logout',authLimit,async(req,res,next)=>{
 try{const token=req.cookies?.[cookieName];if(typeof token==='string')await db.session.deleteMany({where:{tokenHash:hash(token)}});res.clearCookie(cookieName,cookieOptions);res.status(204).send()}catch(e){next(e)}
});
app.get('/api/v1/users/me',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const user=await db.user.findUnique({where:{id:req.userId},select:{id:true,name:true,email:true}});if(!user){res.status(404).json({error:'Usuário não encontrado'});return;}res.json({user})}catch(e){next(e)}
});
app.get('/api/v1/weight-logs',requireAuth,async(req:AuthRequest,res,next)=>{
 try{res.json({items:await db.weightLog.findMany({where:{userId:req.userId},orderBy:{recordedAt:'desc'},take:100})})}catch(e){next(e)}
});
app.post('/api/v1/weight-logs',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const {weightKg,recordedAt}=z.object({weightKg:z.number().min(20).max(400),recordedAt:z.string().datetime().optional()}).parse(req.body);const item=await db.weightLog.create({data:{userId:req.userId!,weightKg,recordedAt:recordedAt?new Date(recordedAt):new Date()}});res.status(201).json({item})}catch(e){next(e)}
});
// Notes are always scoped to the authenticated user.
const noteInput=z.object({title:z.string().trim().min(1).max(120),body:z.string().max(20000),category:z.string().trim().min(1).max(40)}).strict();
const noteUpdate=noteInput.partial().extend({pinned:z.boolean().optional()}).strict().refine(v=>Object.keys(v).length>0,'Informe pelo menos um campo');
const noteId=z.string().cuid();
app.get('/api/v1/notes',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const items=await db.note.findMany({where:{userId:req.userId!},orderBy:[{pinned:'desc'},{updatedAt:'desc'}],take:200});res.json({items})}catch(e){next(e)}
});
app.post('/api/v1/notes',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const input=noteInput.parse(req.body);const item=await db.note.create({data:{...input,userId:req.userId!}});res.status(201).json({item})}catch(e){next(e)}
});
app.patch('/api/v1/notes/:id',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const id=noteId.parse(req.params.id);const input=noteUpdate.parse(req.body);const result=await db.note.updateMany({where:{id,userId:req.userId!},data:input});if(!result.count){res.status(404).json({error:'Nota não encontrada'});return;}const item=await db.note.findFirst({where:{id,userId:req.userId!}});res.json({item})}catch(e){next(e)}
});
app.delete('/api/v1/notes/:id',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const id=noteId.parse(req.params.id);const result=await db.note.deleteMany({where:{id,userId:req.userId!}});if(!result.count){res.status(404).json({error:'Nota não encontrada'});return;}res.status(204).send()}catch(e){next(e)}
});

// Sprint 2.3: authenticated daily workout, nutrition and habit tracking.
const isoDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v},'Data inválida');
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const dailyInput=z.object({
 waterMl:z.number().int().min(0).max(20000),
 meals:z.array(z.number().int().min(0).max(30)).max(31).refine(a=>new Set(a).size===a.length,'Refeições duplicadas'),
 workouts:z.record(z.boolean()).refine(o=>Object.keys(o).length<=100,'Muitos exercícios'),
 loads:z.record(z.string().max(16)).refine(o=>Object.keys(o).length<=100&&Object.values(o).every(v=>v===''||(Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1000)),'Carga inválida'),
 sleepStart:time,sleepEnd:time,sleepSaved:z.boolean()
}).strict();
const preferencesInput=z.object({waterGoal:z.number().int().min(250).max(10000),sleepGoal:z.number().min(1).max(14),startWeight:z.number().min(20).max(400),goalWeight:z.number().min(20).max(400)}).strict();
app.get('/api/v1/daily-records',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const from=isoDate.parse(req.query.from),to=isoDate.parse(req.query.to);if(from>to||Math.abs(Date.parse(to)-Date.parse(from))>92*86400000){res.status(400).json({error:'Intervalo máximo: 92 dias'});return;}
 const items=await db.dailyRecord.findMany({where:{userId:req.userId!,date:{gte:from,lte:to}},orderBy:{date:'asc'},take:93});res.json({items});}catch(e){next(e)}
});
app.get('/api/v1/daily-records/:date',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const date=isoDate.parse(req.params.date);const item=await db.dailyRecord.findUnique({where:{userId_date:{userId:req.userId!,date}}});res.json({item});}catch(e){next(e)}
});
app.put('/api/v1/daily-records/:date',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const date=isoDate.parse(req.params.date),input=dailyInput.parse(req.body);const item=await db.dailyRecord.upsert({where:{userId_date:{userId:req.userId!,date}},create:{userId:req.userId!,date,...input},update:input});res.json({item});}catch(e){next(e)}
});
app.get('/api/v1/preferences',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const item=await db.userPreferences.findUnique({where:{userId:req.userId!}});res.json({item:item??{waterGoal:2500,sleepGoal:8,startWeight:50,goalWeight:70}});}catch(e){next(e)}
});
app.put('/api/v1/preferences',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const input=preferencesInput.parse(req.body);const item=await db.userPreferences.upsert({where:{userId:req.userId!},create:{userId:req.userId!,...input},update:input});res.json({item});}catch(e){next(e)}
});

// Sprint 2.4: user-scoped weight history, private photos and dashboard summary.
app.delete('/api/v1/weight-logs/:id',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const id=z.string().cuid().parse(req.params.id);const result=await db.weightLog.deleteMany({where:{id,userId:req.userId!}});if(!result.count){res.status(404).json({error:'Registro não encontrado'});return;}res.status(204).send()}catch(e){next(e)}
});
const photoInput=z.object({date:isoDate,weightKg:z.number().min(20).max(400),note:z.string().max(250),imageData:z.string().max(260000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/)}).strict();
// Sprint 3.2: photo metadata stays in PostgreSQL; new JPEG bytes live in a private volume.
const publicPhoto=(p:{id:string;date:string;weightKg:number;note:string;imageData:string;createdAt:Date})=>({id:p.id,date:p.date,weightKg:p.weightKg,note:p.note,createdAt:p.createdAt,imageUrl:`/api/v1/photos/${p.id}/image`});
app.get('/api/v1/photos',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const items=await db.progressPhoto.findMany({where:{userId:req.userId!},orderBy:{createdAt:'desc'},take:20});res.set('Cache-Control','no-store');res.json({items:items.map(publicPhoto)})}catch(e){next(e)}
});
app.get('/api/v1/photos/:id/image',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const id=z.string().cuid().parse(req.params.id);const photo=await db.progressPhoto.findFirst({where:{id,userId:req.userId!}});if(!photo){res.status(404).json({error:'Foto não encontrada'});return;}
 const bytes=isPrivatePhoto(photo.imageData)?await readPrivatePhoto(photo.imageData):Buffer.from(photo.imageData.split(',')[1]||'','base64');
 res.set({'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});res.send(bytes);
 }catch(e){next(e)}
});
app.post('/api/v1/photos',requireAuth,async(req:AuthRequest,res,next)=>{
 let marker:string|undefined;
 try{const input=photoInput.parse(req.body);const count=await db.progressPhoto.count({where:{userId:req.userId!}});if(count>=20){res.status(409).json({error:'Limite de 20 fotos. Exclua uma antes de adicionar outra.'});return;}
 marker=await savePrivatePhoto(input.imageData);
 const item=await db.progressPhoto.create({data:{date:input.date,weightKg:input.weightKg,note:input.note,imageData:marker,userId:req.userId!}});
 res.status(201).json({item:publicPhoto(item)});
 }catch(e){if(marker)await deletePrivatePhoto(marker).catch(()=>{});next(e)}
});
app.delete('/api/v1/photos/:id',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const id=z.string().cuid().parse(req.params.id);const photo=await db.progressPhoto.findFirst({where:{id,userId:req.userId!}});if(!photo){res.status(404).json({error:'Foto não encontrada'});return;}
 await db.progressPhoto.deleteMany({where:{id,userId:req.userId!}});await deletePrivatePhoto(photo.imageData);res.status(204).send();
 }catch(e){next(e)}
});
app.get('/api/v1/dashboard',requireAuth,async(req:AuthRequest,res,next)=>{
 try{const date=isoDate.parse(req.query.date);const [record,prefs,weights,photos]=await Promise.all([
 db.dailyRecord.findUnique({where:{userId_date:{userId:req.userId!,date}}}),
 db.userPreferences.findUnique({where:{userId:req.userId!}}),
 db.weightLog.findMany({where:{userId:req.userId!},orderBy:{recordedAt:'desc'},take:30}),
 db.progressPhoto.count({where:{userId:req.userId!}})
 ]);res.json({record,preferences:prefs??{waterGoal:2500,sleepGoal:8,startWeight:50,goalWeight:70},weights,photoCount:photos});}catch(e){next(e)}
});

// Sprint 3.1: explicit, all-or-nothing migration of legacy fitness data.
// Import is allowed only into an empty account to avoid overwrites and duplicates.
const importNote=z.object({title:z.string().trim().min(1).max(120),body:z.string().max(20000),category:z.string().trim().min(1).max(40),pinned:z.boolean()}).strict();
const importWeight=z.object({date:isoDate,value:z.number().min(20).max(400)}).strict();
const importPhoto=z.object({date:isoDate,weightKg:z.number().min(20).max(400),note:z.string().max(250),imageData:z.string().max(260000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/)}).strict();
const importDay=dailyInput.extend({date:isoDate}).strict();
const importInput=z.object({
 version:z.literal(1),
 preferences:preferencesInput,
 days:z.array(importDay).max(365),
 weights:z.array(importWeight).max(100),
 notes:z.array(importNote).max(200),
 photos:z.array(importPhoto).max(20)
}).strict().refine(v=>new Set(v.days.map(d=>d.date)).size===v.days.length,'Dias duplicados');
app.post('/api/v1/migration/fitness',requireAuth,async(req:AuthRequest,res,next)=>{
 try{
  const input=importInput.parse(req.body);
  const userId=req.userId!;
  const result=await db.$transaction(async tx=>{
   // Serialize imports for this user, including concurrent requests.
   await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
   const [notes,days,weights,photos,preferences]=await Promise.all([
    tx.note.count({where:{userId}}),tx.dailyRecord.count({where:{userId}}),
    tx.weightLog.count({where:{userId}}),tx.progressPhoto.count({where:{userId}}),
    tx.userPreferences.count({where:{userId}})
   ]);
   if(notes||days||weights||photos||preferences)return null;
   await tx.userPreferences.create({data:{userId,...input.preferences}});
   if(input.days.length)await tx.dailyRecord.createMany({data:input.days.map(({date,...fields})=>({userId,date,...fields}))});
   if(input.weights.length)await tx.weightLog.createMany({data:input.weights.map(w=>({userId,weightKg:w.value,recordedAt:new Date(w.date+'T12:00:00.000Z')}))});
   if(input.notes.length)await tx.note.createMany({data:input.notes.map(n=>({userId,...n}))});
   if(input.photos.length)await tx.progressPhoto.createMany({data:input.photos.map(p=>({userId,date:p.date,weightKg:p.weightKg,note:p.note,imageData:p.imageData}))});
   return {days:input.days.length,weights:input.weights.length,notes:input.notes.length,photos:input.photos.length};
  },{timeout:20000});
  if(!result){res.status(409).json({error:'Esta conta já possui dados. A importação não substitui nem mescla registros existentes.'});return;}
  res.status(201).json({imported:result});
 }catch(e){next(e)}
});

app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
 if(err instanceof ZodError){res.status(400).json({error:'Dados inválidos',issues:err.flatten()});return;}
 // Avoid printing request bodies, tokens, photo data, or raw database errors.
 console.error('Unhandled API error', {requestId:res.locals.requestId, type:err instanceof Error?err.name:'unknown'});
 res.status(500).json({error:'Erro interno',requestId:res.locals.requestId});
});
export {app, db};
