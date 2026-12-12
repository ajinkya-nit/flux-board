import { useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import { GripHorizontal, MessageSquare } from 'lucide-react';
import { useUser } from '@clerk/react';
import { useBoardStore } from '../lib/zustand.js';

export default function StickyNode({ id, data, isConnectable }) {
  const selected = useBoardStore(state => state.selectedNodeId === id);
  const select = useBoardStore(state => state.setSelectedNodeId);
  const updateText = useBoardStore(state => state.updateStickyNoteText);
  const addComment = useBoardStore(state => state.addComment);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const { user } = useUser();
  const comments = data.comments || [];
  const portStyle = { width: 14, height: 14, background: '#475569', border: '2px solid white' };

  function submit(event) {
    event.preventDefault();
    if (!isConnectable || !draft.trim()) return;
    addComment(id, {
      id: crypto.randomUUID(),
      text: draft.trim(),
      author: user?.fullName || user?.username || 'Collaborator',
    });
    setDraft('');
  }

  return (
    <div className={`relative flex w-56 flex-col rounded-lg shadow-lg ${selected ? 'ring-2 ring-blue-500' : ''}`}
      style={{ backgroundColor: data.color }}>
      <Handle type="target" position={Position.Top} style={portStyle} title="Connect here from another note" />
      <div title="Drag to move note" className="flex h-7 cursor-grab items-center justify-center border-b border-black/10">
        <GripHorizontal size={16} className="text-black/40" />
      </div>
      <textarea aria-label="Note text" placeholder="Type something..." autoFocus={selected && isConnectable}
        className="nodrag nopan nowheel h-36 resize-none bg-transparent p-3 text-gray-800 outline-none"
        style={{ fontFamily: data.fontFamily }} value={data.text} readOnly={!isConnectable}
        onFocus={() => isConnectable && select(id)} onChange={event => updateText(id, event.target.value)}
        onKeyDown={event => event.stopPropagation()} />
      <button type="button" aria-expanded={open} className="nodrag nopan mx-3 mb-3 flex items-center gap-2 self-start text-xs"
        onClick={() => setOpen(!open)}><MessageSquare size={15} />Comments ({comments.length})</button>
      {open && <div className="nodrag nopan nowheel border-t border-black/10 p-3 text-sm" onKeyDown={event => event.stopPropagation()}>
        <ul className="nowheel max-h-40 space-y-2 overflow-auto">
          {comments.map(comment => <li key={comment.id} className="break-words"><strong>{comment.author}</strong><p>{comment.text}</p></li>)}
        </ul>
        {isConnectable && <form onSubmit={submit} className="mt-2 flex gap-1">
          <input aria-label="Comment" placeholder="Add a comment" maxLength={1000} value={draft}
            onChange={event => setDraft(event.target.value)} className="min-w-0 flex-1 rounded bg-white/75 px-2 py-1" />
          <button disabled={!draft.trim()} className="rounded px-2 font-medium disabled:opacity-40">Post</button>
        </form>}
      </div>}
      <Handle type="source" position={Position.Bottom} style={portStyle} title="Drag to the top dot of another note" />
    </div>
  );
}
