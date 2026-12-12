import { Shapes, Pencil, Group, Workflow, LayoutGrid } from 'lucide-react';
import { useRef, useState } from 'react';
import { useReactFlow } from '@xyflow/react';
import { arrangeNodes, groupNodes, makeNode } from '../lib/canvasElements';
import { useBoardStore } from '../lib/zustand';

const labels = { shape:'Flowchart shape', text:'Text block', image:'Image', code:'Code snippet', checklist:'Checklist', frame:'Resizable frame' };

export default function EditingTools() {
  const {screenToFlowPosition, fitView, getZoom} = useReactFlow();
  const tool = useBoardStore(s=>s.activeTool);
  const setTool = useBoardStore(s=>s.setActiveTool);
  const canGroup = useBoardStore(s=>s.nodes.some(n=>!n.parentId && n.type!=='frame' && (n.selected || n.id===s.selectedNodeId)));
  const [ink,setInk] = useState('#2463eb');
  const [width,setWidth] = useState(4);
  const [layout,setLayout] = useState('tree');
  const stroke = useRef(null);
  const [preview,setPreview] = useState([]);
  const drawing = ['pen','highlighter','eraser'].includes(tool);
  const weight = tool==='highlighter' ? width*3 : width;

  function erase(e) {
    const id = document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.dataset.stroke)?.dataset.stroke;
    if (id) useBoardStore.setState(s=>({nodes:s.nodes.filter(n=>n.id!==id),edges:s.edges.filter(edge=>edge.source!==id && edge.target!==id)}));
  }
  function sample(e) {
    if (!stroke.current) return;
    if (tool==='eraser') return erase(e);
    stroke.current.push({x:e.clientX,y:e.clientY});
    setPreview([...stroke.current]);
  }
  function finish(e) {
    if (!stroke.current) return;
    sample(e);
    if (tool!=='eraser') {
      const points=stroke.current.map(p=>screenToFlowPosition(p));
      const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
      const x=Math.min(...xs)-weight, y=Math.min(...ys)-weight;
      const node=makeNode('stroke',{x,y},{points:points.map(p=>({x:p.x-x,y:p.y-y})),ink,weight,highlight:tool==='highlighter'});
      node.width=Math.max(...xs)-x+weight;
      node.height=Math.max(...ys)-y+weight;
      useBoardStore.setState(s=>({nodes:[...s.nodes,node]}));
    }
    stroke.current=null;
    setPreview([]);
  }

  return <>
    {drawing && <svg aria-label="Drawing surface" className="absolute inset-0 z-[4] h-full w-full touch-none cursor-crosshair"
      onPointerDown={e=>{if(!e.isPrimary || e.button!==0)return; e.currentTarget.setPointerCapture(e.pointerId);stroke.current=[];sample(e);}}
      onPointerMove={e=>e.isPrimary && sample(e)} onPointerUp={e=>e.isPrimary && finish(e)} onPointerCancel={()=>{stroke.current=null;setPreview([]);}}>
      <polyline points={preview.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke={ink} strokeWidth={weight*getZoom()} opacity={tool==='highlighter'?.35:1} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>}
    <aside className="absolute top-20 left-4 z-10 flex select-none max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 text-sm shadow">
      <label className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-slate-50"><Shapes aria-hidden size={17} /><select aria-label="Insert element" value={tool.startsWith('insert-')?tool.slice(7):''} onChange={e=>setTool('insert-'+e.target.value)}>
        <option value="" disabled>Insert…</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-slate-50"><Pencil aria-hidden size={17} /><select aria-label="Drawing tool" value={drawing?tool:''} onChange={e=>setTool(e.target.value || 'pointer')}>
        <option value="">Draw…</option><option value="pen">Pen</option><option value="highlighter">Highlighter</option><option value="eraser">Stroke eraser</option></select></label>
      {drawing && tool!=='eraser' && <><input type="color" aria-label="Stroke color" value={ink} onChange={e=>setInk(e.target.value)} className="w-7" />
        <input type="range" aria-label="Stroke width" min="1" max="16" value={width} onChange={e=>setWidth(Number(e.target.value))} className="w-16" /></>}
      <button disabled={!canGroup} className="flex items-center gap-1.5 rounded-lg px-2 py-1 disabled:opacity-40" title="Select nodes, then group them into a frame"
        onClick={()=>useBoardStore.setState(s=>({nodes:groupNodes(s.nodes,s.selectedNodeId)}))}><Group size={17} aria-hidden />Group</button>
      <label className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-slate-50"><Workflow aria-hidden size={17} /><select aria-label="Arrangement" value={layout} onChange={e=>setLayout(e.target.value)}><option value="tree">Tree</option><option value="mind">Mind map</option><option value="flow">Flowchart</option></select></label>
      <button className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 text-white" onClick={()=>{
        useBoardStore.setState(s=>({nodes:arrangeNodes(s.nodes,s.edges,layout)}));
        requestAnimationFrame(()=>fitView({padding:.15,duration:250}));
      }}><LayoutGrid size={16} aria-hidden />Arrange</button>
      {tool.startsWith('insert-') && <span>Click the canvas to place</span>}
    </aside>
  </>;
}

