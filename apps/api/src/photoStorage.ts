import {randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
const root=resolve(process.env.PHOTO_STORAGE_DIR||'./private-photos');
const prefix='private-file:';
export function isPrivatePhoto(value:string){return value.startsWith(prefix)}
export function photoKey(value:string){const key=value.slice(prefix.length);if(!/^[a-f0-9-]{36}\.jpg$/.test(key))throw Error('Invalid private photo key');return key}
export function decodeJpegDataUrl(value:string){
 if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('Invalid JPEG data URL');
 const data=Buffer.from(value.split(',')[1],'base64');
 if(data.length<4||data.length>195000||data[0]!==0xff||data[1]!==0xd8||data[data.length-2]!==0xff||data[data.length-1]!==0xd9)throw Error('Invalid JPEG bytes or size');
 return data;
}
export async function savePrivatePhoto(dataUrl:string){const bytes=decodeJpegDataUrl(dataUrl);const key=randomUUID()+'.jpg';await mkdir(root,{recursive:true,mode:0o700});await writeFile(join(root,key),bytes,{flag:'wx',mode:0o600});return prefix+key}
export async function readPrivatePhoto(marker:string){return readFile(join(root,photoKey(marker)))}
export async function deletePrivatePhoto(marker:string){if(!isPrivatePhoto(marker))return;await unlink(join(root,photoKey(marker))).catch((e:NodeJS.ErrnoException)=>{if(e.code!=='ENOENT')throw e})}
