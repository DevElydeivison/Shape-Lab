import {app, db} from './server.js';
const port=Number(process.env.PORT||3333);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT inválida');
const listener=app.listen(port,()=>console.log(`ShapeLab API escutando na porta ${port}`));
let stopping=false;
async function shutdown(signal:string){
 if(stopping)return;
 stopping=true;
 console.log(`Encerramento solicitado (${signal})`);
 const force=setTimeout(()=>{console.error('Tempo de encerramento excedido');process.exit(1)},10000);
 force.unref();
 try{
  await new Promise<void>((resolve,reject)=>listener.close(err=>err?reject(err):resolve()));
  await db.$disconnect();
  clearTimeout(force);
  process.exitCode=0;
 }catch(err){
  console.error('Falha ao encerrar recursos',err instanceof Error?err.name:'unknown');
  process.exitCode=1;
 }
}
process.once('SIGINT',()=>{void shutdown('SIGINT')});
process.once('SIGTERM',()=>{void shutdown('SIGTERM')});
