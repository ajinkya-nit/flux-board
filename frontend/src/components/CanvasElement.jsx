import { useRef } from 'react';
import { Handle, Position, NodeResizer } from '@xyflow/react';
import { useBoardStore } from '../lib/zustand';
import { releaseFrame } from '../lib/canvasElements';

function changeNode(id, patch) {
  useBoardStore.setState(state => ({
    nodes: state.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, ...patch } } : n),
  }));
}

export default function CanvasElement({ id, type, data, selected, isConnectable: editable }) {
  const originalFrame = useRef(null);
  const field = { value: data.text || '', readOnly: !editable, onChange: e => changeNode(id, { text: e.target.value }),
    'aria-label': type + ' text', className: 'nodrag nopan nowheel w-full resize-none bg-transparent p-2 outline-none' };
  if (type === 'stroke') {
    const { points = [], ink, weight, highlight } = data;
    return <svg width="100%" height="100%" style={{overflow:'visible',pointerEvents:'none'}}>
      <polyline data-stroke={id} points={points.map(p => p.x + ',' + p.y).join(' ')} fill="none"
        stroke={ink} strokeWidth={weight} strokeOpacity={highlight ? .35 : 1} strokeLinecap="round" strokeLinejoin="round" style={{pointerEvents:'stroke'}} />
    </svg>;
  }
  if (type === 'frame') {
    function collapse() {
      useBoardStore.setState(state => ({ nodes: state.nodes.map(n => {
        if (n.parentId === id) return { ...n, hidden: !data.collapsed };
        if (n.id !== id) return n;
        return { ...n, height: data.collapsed ? data.expandedHeight || 320 : 48,
          data: { ...n.data, expandedHeight: data.collapsed ? data.expandedHeight : n.height, collapsed: !data.collapsed } };
      }) }));
    }
    return <div className="h-full w-full rounded-xl border-2 border-dashed border-slate-400 bg-slate-200/30">
      <NodeResizer isVisible={editable && selected && !data.collapsed} minWidth={220} minHeight={100}
        onResizeStart={(_, bounds) => {
          originalFrame.current = { ...bounds, members: useBoardStore.getState().nodes.filter(n => n.parentId === id) };
        }}
        onResizeEnd={(_, bounds) => {
          const before = originalFrame.current;
          if (!before) return;
          const scaleX = bounds.width / before.width, scaleY = bounds.height / before.height;
          const positions = new Map(before.members.map(n => [n.id, {
            x: n.position.x * scaleX, y: n.position.y * scaleY,
          }]));
          useBoardStore.setState(s => ({ nodes: s.nodes.map(n => positions.has(n.id)
            ? { ...n, position: positions.get(n.id) } : n) }));
          originalFrame.current = null;
        }} />
      <div className="flex items-center gap-2 px-2"><input {...field} placeholder="Frame name" />
        {editable && <><button className="nodrag text-xs" onClick={collapse}>{data.collapsed ? 'Expand' : 'Collapse'}</button>
          <button className="nodrag text-xs" onClick={() => useBoardStore.setState(s => ({nodes:releaseFrame(s.nodes,s.nodes.find(n=>n.id===id))}))}>Ungroup</button></>}
      </div></div>;
  }
  const items = data.items || [];
  const rounded = data.shape === 'terminator' ? 'rounded-full' : 'rounded-lg';
  return <div className={'relative w-56 p-3 shadow-sm ' + rounded + (type === 'code' ? ' bg-slate-900 text-slate-100' : ' border border-slate-300 bg-white')}
    style={{ backgroundColor: type === 'shape' ? data.color : undefined, fontFamily: data.fontFamily }}>
    <Handle type="target" position={Position.Top} />
    {type === 'shape' && editable && <select aria-label="Flowchart shape" className="nodrag block mx-auto text-xs" value={data.shape || 'process'} onChange={e=>changeNode(id,{shape:e.target.value})}>
      <option value="process">Process</option><option value="terminator">Start / End</option></select>}
    {type === 'image' ? <>
      {data.imageUrl && <img src={data.imageUrl} alt={data.text || 'Board image'} draggable={false} className="w-full rounded" />}
      {editable && <input aria-label="Image URL" placeholder="Paste HTTPS image URL" className="nodrag w-full text-xs" defaultValue={data.imageUrl || ''} key={data.imageUrl}
        onBlur={e=>{ const url=e.target.value.trim(); if (!url || /^https:\/\//i.test(url)) changeNode(id,{imageUrl:url}); else { e.target.setCustomValidity('Enter an HTTPS image URL'); e.target.reportValidity(); } }} onChange={e=>e.target.setCustomValidity('')} />}
      <input {...field} placeholder="Caption" />
    </> : type === 'checklist' ? <>
      <input {...field} placeholder="Checklist title" />
      {items.map(item=><label key={item.id} className="nodrag flex items-center gap-2">
        <input type="checkbox" disabled={!editable} checked={item.done} onChange={e=>changeNode(id,{items:items.map(i=>i.id===item.id?{...i,done:e.target.checked}:i)})} />
        <input aria-label="Checklist item" className={'w-full ' + (item.done?'line-through':'')} readOnly={!editable} value={item.text} onChange={e=>changeNode(id,{items:items.map(i=>i.id===item.id?{...i,text:e.target.value}:i)})} /></label>)}
      {editable && <button className="nodrag text-xs text-blue-700" onClick={()=>changeNode(id,{items:[...items,{id:crypto.randomUUID(),text:'',done:false}]})}>+ Add item</button>}
    </> : <textarea {...field} spellCheck={type !== 'code'} rows={type==='code'?5:2} placeholder={type==='code'?'Paste code…':'Enter text…'} style={{fontFamily:type==='code'?'monospace':undefined}} />}
    <Handle type="source" position={Position.Bottom} />
  </div>;
}
