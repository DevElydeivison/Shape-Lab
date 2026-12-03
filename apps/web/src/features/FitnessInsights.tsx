import {useEffect,useMemo,useState} from 'react';
import {MEALS,WORKOUTS} from '@shapelab/shared';
import {dailyApi,progressApi,type CloudDay,type CloudPreferences,type WeightEntry} from '../lib/api';
import {Intro,Panel} from '../components/UI';

type Day=CloudDay&{date:string};
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const num=(v:number)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:1}):'—';
const startOfRange=(days:number)=>{const d=new Date();d.setDate(d.getDate()-days+1);return iso(d)};
const parseLoad=(v:unknown)=>{const n=Number(String(v??'').replace(',','.'));return Number.isFinite(n)&&n>0?n:null};
export function FitnessInsights({userId}:{userId:string}){
 const [days,setDays]=useState<Day[]>([]),[weights,setWeights]=useState<WeightEntry[]>([]);
 const [prefs,setPrefs]=useState<CloudPreferences|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [windowDays,setWindowDays]=useState(30),[exercise,setExercise]=useState('0:0');
 const [calories,setCalories]=useState(2950),[protein,setProtein]=useState(120);
 useEffect(()=>{let alive=true;setLoading(true);setError('');Promise.all([dailyApi.list(startOfRange(windowDays),iso(new Date())),progressApi.weights(),dailyApi.preferences()]).then(([d,w,p])=>{if(!alive)return;setDays(d.items);setWeights(w.items);setPrefs(p.item)}).catch(e=>{if(alive)setError(e instanceof Error?e.message:'Falha ao carregar indicadores')}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[userId,windowDays]);
 const options=WORKOUTS.flatMap((w,i)=>w.items.map(([name],j)=>({id:`${i}:${j}`,label:`${w.day} · ${name}`})));
 const stats=useMemo(()=>{
  const active=days.filter(d=>Object.values(d.workouts||{}).some(Boolean));
  const water=days.length?days.reduce((s,d)=>s+d.waterMl,0)/days.length:0;
  const completedMeals=days.reduce((s,d)=>s+d.meals.length,0);
  const workoutDays=active.length;
  const allWeights=[...weights].sort((a,b)=>new Date(a.recordedAt).getTime()-new Date(b.recordedAt).getTime());
  const currentWeight=allWeights.length?allWeights[allWeights.length-1].weightKg:null;
  const firstWeight=allWeights.length?allWeights[0].weightKg:null;
  const loads=days.map(d=>({date:d.date,load:parseLoad(d.loads?.[exercise])})).filter((x):x is {date:string;load:number}=>x.load!==null).sort((a,b)=>a.date.localeCompare(b.date));
  const best=loads.length?Math.max(...loads.map(x=>x.load)):null;
  const previous=loads.length>1?loads[loads.length-2].load:null;
  const latest=loads.length?loads[loads.length-1].load:null;
  const consumed=days.reduce((s,d)=>s+d.meals.reduce((sum,index)=>sum+(MEALS[index]?.kcal??0),0),0);
  return {water,completedMeals,workoutDays,currentWeight,firstWeight,loads,best,previous,latest,consumed};
 },[days,weights,exercise]);
 const planned=MEALS.reduce((s,m)=>s+m.kcal,0),plannedProtein=MEALS.reduce((s,m)=>s+m.protein,0);
 const targetCalories=Math.max(0,Math.min(8000,calories)),targetProtein=Math.max(0,Math.min(350,protein));
 return <><Intro eyebrow="SPRINT 4 · INTELIGÊNCIA FITNESS" title="Evolua com" em="dados reais." description="Biblioteca de exercícios, histórico de cargas, metas nutricionais e indicadores sincronizados com sua conta."/>
 <div className="s4-toolbar"><label>Período <select value={windowDays} onChange={e=>setWindowDays(Number(e.target.value))}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option></select></label><span>Dados privados da sua conta</span></div>
 {loading&&<Panel title="Carregando">Consultando seu histórico...</Panel>}{error&&<p role="alert" className="error-banner">{error}</p>}
 {!loading&&!error&&<>
 <div className="s4-metrics"><div><small>Treinos registrados</small><strong>{stats.workoutDays}</strong><span>dias no período</span></div><div><small>Água média registrada</small><strong>{num(stats.water/1000)} L</strong><span>por dia com registro</span></div><div><small>Refeições marcadas</small><strong>{stats.completedMeals}</strong><span>{num(stats.consumed)} kcal somadas*</span></div><div><small>Peso mais recente</small><strong>{stats.currentWeight===null?'—':`${num(stats.currentWeight)} kg`}</strong><span>{stats.firstWeight===null?'Sem pesagens':`Desde o primeiro registro: ${num((stats.currentWeight??0)-stats.firstWeight)} kg`}</span></div></div>
 <Panel title="Sprint 4.1 · Biblioteca e progressão de cargas"><p className="hint">Escolha um exercício da sua ficha. A evolução usa as cargas registradas no módulo Treinos, sem criar dados fictícios.</p><label className="s4-field">Exercício<select value={exercise} onChange={e=>setExercise(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label><div className="s4-metrics s4-metrics-3"><div><small>Melhor carga registrada</small><strong>{stats.best===null?'—':`${num(stats.best)} kg`}</strong></div><div><small>Última carga</small><strong>{stats.latest===null?'—':`${num(stats.latest)} kg`}</strong></div><div><small>Variação ante o registro anterior</small><strong>{stats.latest===null||stats.previous===null?'—':`${stats.latest>=stats.previous?'+':''}${num(stats.latest-stats.previous)} kg`}</strong></div></div>{stats.loads.length?<div className="s4-history" aria-label="Histórico de cargas">{stats.loads.slice(-12).map(x=><div key={x.date}><time>{x.date.split('-').reverse().join('/')}</time><div className="s4-bar"><span style={{width:`${100*x.load/Math.max(1,stats.best??1)}%`}}/></div><strong>{num(x.load)} kg</strong></div>)}</div>:<p className="hint">Nenhuma carga registrada para este exercício no período.</p>}<details><summary>Ver biblioteca de exercícios</summary><div className="s4-library">{WORKOUTS.map((w,i)=><section key={i}><h3>{w.day} · {w.name}</h3><p>{w.focus}</p><ul>{w.items.map(([name,reps],j)=><li key={j}>{name} — {reps}</li>)}</ul></section>)}</div></details></Panel>
 <Panel title="Sprint 4.2 · Planejamento nutricional"><p className="hint">Metas informativas e editáveis nesta tela. Não alteram automaticamente o plano alimentar salvo; o cálculo das refeições usa estimativas do cardápio atual.</p><div className="s4-inputs"><label>Meta diária (kcal)<input type="number" min="1000" max="8000" step="50" value={calories} onChange={e=>setCalories(Number(e.target.value))}/></label><label>Meta de proteína (g)<input type="number" min="0" max="350" step="5" value={protein} onChange={e=>setProtein(Number(e.target.value))}/></label></div><div className="s4-metrics s4-metrics-3"><div><small>Cardápio de referência</small><strong>{num(planned)} kcal</strong></div><div><small>Proteína do cardápio</small><strong>{num(plannedProtein)} g</strong></div><div><small>Diferença para meta</small><strong>{num(targetCalories-planned)} kcal</strong></div></div><div className="s4-bar s4-bar-large"><span style={{width:`${Math.min(100,100*planned/Math.max(1,targetCalories))}%`}}/></div><p className="hint">Proteína de referência: {num(plannedProtein)} g / {num(targetProtein)} g. Confirme os valores do hipercalórico pelo rótulo real.</p></Panel>
 <Panel title="Sprint 4.3 · Indicadores e consistência"><div className="s4-metrics s4-metrics-3"><div><small>Refeições por dia com registro</small><strong>{days.length?num(stats.completedMeals/days.length):'—'}</strong></div><div><small>Meta de água</small><strong>{prefs?`${num(prefs.waterGoal/1000)} L`:'—'}</strong></div><div><small>Meta de peso</small><strong>{prefs?`${num(prefs.goalWeight)} kg`:'—'}</strong></div></div><p className="hint">Os indicadores são calculados a partir dos registros encontrados na API. Dias sem registro não são tratados como dias de adesão comprovada. *Calorias estimadas pelo cardápio, não por pesagem real dos alimentos.</p></Panel>
 <Panel title="Sprint 4.4 · Personalização e privacidade"><p>Seu período de análise pode ser alterado entre 7, 30 e 90 dias. As cargas, pesagens e refeições são consultadas na conta autenticada. As metas nutricionais deste painel são apenas uma simulação local, sem sincronização.</p><p className="hint">Para atualizar metas persistentes de água, sono e peso, utilize os módulos Hábitos e Evolução. Nenhuma informação deste painel é enviada a serviços de terceiros.</p></Panel>
 </>}</>;
}
