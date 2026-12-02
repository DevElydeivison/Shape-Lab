const BASE=(import.meta.env.VITE_API_URL||'http://localhost:3333')+'/api/v1';
export type ApiUser={id:string;name:string;email:string};
export async function api<T>(path:string,options:RequestInit={}):Promise<T>{
 const res=await fetch(BASE+path,{...options,credentials:'include',headers:{'Content-Type':'application/json',...options.headers}});
 if(!res.ok){const body=await res.json().catch(()=>({error:'Erro de conexão'}));throw new Error(body.error||`Erro ${res.status}`)}
 return res.status===204?undefined as T:res.json() as Promise<T>;
}
export const authApi={me:()=>api<{user:ApiUser}>('/users/me'),register:(name:string,email:string,password:string)=>api<{user:ApiUser}>('/auth/register',{method:'POST',body:JSON.stringify({name,email,password})}),login:(email:string,password:string)=>api<{user:ApiUser}>('/auth/login',{method:'POST',body:JSON.stringify({email,password})}),logout:()=>api<void>('/auth/logout',{method:'POST'})};

export type CloudNote={id:string;title:string;body:string;category:string;pinned:boolean;createdAt:string;updatedAt:string};
export const notesApi={
 list:()=>api<{items:CloudNote[]}>('/notes'),
 create:(value:{title:string;body:string;category:string})=>api<{item:CloudNote}>('/notes',{method:'POST',body:JSON.stringify(value)}),
 update:(id:string,value:Partial<Pick<CloudNote,'title'|'body'|'category'|'pinned'>>)=>api<{item:CloudNote}>(`/notes/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(value)}),
 remove:(id:string)=>api<void>(`/notes/${encodeURIComponent(id)}`,{method:'DELETE'})
};

export type CloudDay={waterMl:number;meals:number[];workouts:Record<string,boolean>;loads:Record<string,string>;sleepStart:string;sleepEnd:string;sleepSaved:boolean};
export type CloudPreferences={waterGoal:number;sleepGoal:number;startWeight:number;goalWeight:number};
export const dailyApi={
 get:(date:string)=>api<{item:(CloudDay&{id:string;date:string})|null}>(`/daily-records/${date}`),
 list:(from:string,to:string)=>api<{items:(CloudDay&{date:string})[]}>(`/daily-records?from=${from}&to=${to}`),
 save:(date:string,value:CloudDay)=>api<{item:CloudDay}>(`/daily-records/${date}`,{method:'PUT',body:JSON.stringify(value)}),
 preferences:()=>api<{item:CloudPreferences}>('/preferences'),
 savePreferences:(value:CloudPreferences)=>api<{item:CloudPreferences}>('/preferences',{method:'PUT',body:JSON.stringify(value)})
};

export type WeightEntry={id:string;weightKg:number;recordedAt:string};
export const photoImageUrl=(path:string)=>(import.meta.env.VITE_API_URL||'http://localhost:3333')+path;
export type ProgressPhoto={id:string;date:string;weightKg:number;note:string;imageUrl:string;createdAt:string};
export const progressApi={
 weights:()=>api<{items:WeightEntry[]}>('/weight-logs'),
 addWeight:(weightKg:number,recordedAt?:string)=>api<{item:WeightEntry}>('/weight-logs',{method:'POST',body:JSON.stringify({weightKg,...(recordedAt?{recordedAt}:{})})}),
 deleteWeight:(id:string)=>api<void>(`/weight-logs/${encodeURIComponent(id)}`,{method:'DELETE'}),
 photos:()=>api<{items:ProgressPhoto[]}>('/photos'),
 addPhoto:(value:{date:string;weightKg:number;note:string;imageData:string})=>api<{item:ProgressPhoto}>('/photos',{method:'POST',body:JSON.stringify(value)}),
 deletePhoto:(id:string)=>api<void>(`/photos/${encodeURIComponent(id)}`,{method:'DELETE'}),
 dashboard:(date:string)=>api<{record:(CloudDay&{date:string})|null;preferences:CloudPreferences;weights:WeightEntry[];photoCount:number}>(`/dashboard?date=${encodeURIComponent(date)}`)
};

export type FitnessImport={version:1;preferences:CloudPreferences;days:(CloudDay&{date:string})[];weights:{date:string;value:number}[];notes:{title:string;body:string;category:string;pinned:boolean}[];photos:{date:string;weightKg:number;note:string;imageData:string}[]};
export const migrationApi={import:(payload:FitnessImport)=>api<{imported:{days:number;weights:number;notes:number;photos:number}}>('/migration/fitness',{method:'POST',body:JSON.stringify(payload)})};
