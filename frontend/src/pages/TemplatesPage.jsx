import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignInButton, useUser } from '@clerk/react';
import { templates } from '../lib/templates';
import { useAuthenticatedApi } from '../hooks/useAuthenticatedApi';

function Preview({template}) {
  const {nodes,edges}=template;
  return <svg viewBox="-30 -35 840 480" className="w-full rounded-xl bg-slate-50" aria-label={template.title+' preview'}>
    {edges.map(edge=>{
      const a=nodes.find(n=>n.id===edge.source).position, b=nodes.find(n=>n.id===edge.target).position;
      return <line key={edge.id} x1={a.x+110} y1={a.y+50} x2={b.x+110} y2={b.y+50} stroke="#94a3b8" strokeWidth="6"/>;
    })}
    {nodes.map(n=><g key={n.id} transform={'translate('+n.position.x+' '+n.position.y+')'}>
      <rect width="220" height={n.type==='stickyNote'?180:100} rx={n.data.shape==='terminator'?50:12} fill={n.data.color}/>
      <foreignObject x="15" y="17" width="190" height="100"><div style={{fontSize:21,color:'#1e293b'}}>{n.data.text}</div></foreignObject>
    </g>)}
  </svg>;
}

export default function TemplatesPage() {
  const api=useAuthenticatedApi(), navigate=useNavigate();
  const {isSignedIn,isLoaded}=useUser();
  const [busy,setBusy]=useState(''), [error,setError]=useState('');
  async function create(template) {
    setBusy(template.title);setError('');
    try {
      const {data}=await api.post('/boards',{title:template.title,nodes:template.nodes,edges:template.edges});
      navigate('/dashboard/canvas/'+data.data._id);
    } catch {setError('Could not create the board. Please try again.');}
    finally {setBusy('');}
  }
  return <main className="mx-auto max-w-6xl px-6 py-12 text-slate-900">
    <Link className="text-sm text-blue-700" to={isSignedIn?'/dashboard':'/'}>&larr; {isSignedIn?'Your boards':'Home'}</Link>
    <h1 className="my-8 text-4xl font-bold">Board templates</h1>
    {error && <p role="alert">{error}</p>}
    <div className="grid gap-5 md:grid-cols-3">{templates.map(t=><article key={t.title} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4">
      <Preview template={t}/><h2 className="text-xl font-semibold">{t.title}</h2><p className="mb-auto text-sm text-slate-600">{t.description}</p>
      {isSignedIn ? <button disabled={Boolean(busy)} onClick={()=>create(t)} className="rounded-lg bg-blue-700 p-2 text-white">{busy===t.title?'Creating…':'Use template'}</button>
      : <SignInButton mode="modal" forceRedirectUrl="/templates"><button disabled={!isLoaded} className="rounded-lg bg-blue-700 p-2 text-white">Sign in to use template</button></SignInButton>}
    </article>)}</div>
  </main>;
}

