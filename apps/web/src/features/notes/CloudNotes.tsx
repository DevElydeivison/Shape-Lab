import {useEffect,useState} from 'react';
import {Plus,Pin,Trash2} from 'lucide-react';
import {notesApi,type CloudNote} from '../../lib/api';
import {Intro,Panel} from '../../components/UI';

export function CloudNotes({userId}:{userId:string}){
 const [notes,setNotes]=useState<CloudNote[]>([]);
 const [selected,setSelected]=useState<string|null>(null);
 const [query,setQuery]=useState('');
 const [title,setTitle]=useState('');
 const [body,setBody]=useState('');
 const [category,setCategory]=useState('Pessoal');
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{let active=true;setLoading(true);setNotes([]);setSelected(null);notesApi.list().then(({items})=>{if(active)setNotes(items)}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Falha ao carregar notas')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[userId]);
 const activeNote=notes.find(n=>n.id===selected);
 const filtered=notes.filter(n=>(n.title+' '+n.body+' '+n.category).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updatedAt.localeCompare(a.updatedAt));
 function select(n:CloudNote){setSelected(n.id);setTitle(n.title);setBody(n.body);setCategory(n.category)}
 function reset(){setSelected(null);setTitle('');setBody('');setCategory('Pessoal')}
 async function save(){if(!title.trim()||busy)return;setBusy(true);setError('');try{const payload={title:title.trim(),body,category:category.trim()||'Pessoal'};const {item}=selected?await notesApi.update(selected,payload):await notesApi.create(payload);setNotes(prev=>[item,...prev.filter(n=>n.id!==item.id)]);select(item)}catch(e){setError(e instanceof Error?e.message:'Erro ao salvar nota')}finally{setBusy(false)}}
 async function togglePin(){if(!activeNote||busy)return;setBusy(true);setError('');try{const {item}=await notesApi.update(activeNote.id,{pinned:!activeNote.pinned});setNotes(prev=>prev.map(n=>n.id===item.id?item:n))}catch(e){setError(e instanceof Error?e.message:'Erro ao fixar nota')}finally{setBusy(false)}}
 async function remove(){if(!activeNote||busy||!window.confirm('Excluir esta nota?'))return;setBusy(true);setError('');try{await notesApi.remove(activeNote.id);setNotes(prev=>prev.filter(n=>n.id!==activeNote.id));reset()}catch(e){setError(e instanceof Error?e.message:'Erro ao excluir nota')}finally{setBusy(false)}}
 return <><Intro eyebrow="SEU ESPAÇO" title="Anotações" em="sincronizadas com sua conta." description="Suas notas ficam armazenadas no banco de dados e são acessíveis somente com sua sessão."/>
 {error&&<p className="error-banner" role="alert">{error}</p>}
 <div className="life-grid"><Panel title="Minhas notas"><div className="life-form"><input className="life-input" placeholder="Buscar notas..." value={query} onChange={e=>setQuery(e.target.value)}/><button className="life-button" onClick={reset}><Plus size={16}/> Nova nota</button></div><div className="life-list">{loading?<p className="life-muted">Carregando...</p>:filtered.length===0?<p className="life-muted">Nenhuma nota encontrada.</p>:filtered.map(n=><button className={`life-note ${selected===n.id?'life-note-active':''}`} key={n.id} onClick={()=>select(n)}><strong>{n.pinned?'📌 ':''}{n.title}</strong><small className="life-muted">{n.category} · {new Date(n.updatedAt).toLocaleDateString('pt-BR')}</small><span>{n.body.slice(0,100)||'Sem conteúdo'}</span></button>)}</div></Panel>
 <Panel title={activeNote?'Editar nota':'Criar nota'}><form className="life-form" onSubmit={e=>{e.preventDefault();void save()}}><label className="life-label">Título<input className="life-input" required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="life-label">Categoria<input className="life-input" maxLength={40} value={category} onChange={e=>setCategory(e.target.value)}/></label><label className="life-label">Conteúdo<textarea className="life-input life-textarea" maxLength={20000} value={body} onChange={e=>setBody(e.target.value)}/></label><button className="life-button" type="submit" disabled={busy}>{busy?'Salvando...':'Salvar nota'}</button>{activeNote&&<div className="life-actions"><button type="button" className="life-button secondary" disabled={busy} onClick={()=>void togglePin()}><Pin size={16}/>{activeNote.pinned?'Desafixar':'Fixar'}</button><button type="button" className="life-button danger" disabled={busy} onClick={()=>void remove()}><Trash2 size={16}/> Excluir</button></div>}</form></Panel></div></>
}
