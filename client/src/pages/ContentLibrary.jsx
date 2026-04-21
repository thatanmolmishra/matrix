import { useState, useEffect } from 'react';
import { contentLibrary as api, tags as tagsApi } from '../services/api';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2, Library, Copy, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const TYPES = ['caption','hook','hashtag'];

export default function ContentLibrary() {
  const [list, setList] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ type:'caption', content:'', category:'', tags:[] });

  const load = () => { const params = {}; if(filterType) params.type=filterType; api.getAll(params).then(r=>{setList(r.data);setLoading(false)}); };
  useEffect(() => { load(); tagsApi.getAll().then(r=>setTags(r.data)); }, []);
  useEffect(() => { load(); }, [filterType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.update(editing, form); else await api.create(form);
      toast.success(editing?'Updated':'Created');
      setShowModal(false); setEditing(null); load();
    } catch (err) { toast.error('Failed'); }
  };

  const copy = (text) => { navigator.clipboard.writeText(text); toast.success('Copied!'); };
  const filtered = list.filter(c => c.content.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Content Library</h2>
        <button onClick={()=>{setEditing(null);setForm({type:'caption',content:'',category:'',tags:[]});setShowModal(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Content</button>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300"/><input value={search} onChange={e=>setSearch(e.target.value)} className="input-field pl-9" placeholder="Search content..."/></div>
        <div className="flex gap-1">{['','caption','hook','hashtag'].map(t=>(
          <button key={t} onClick={()=>setFilterType(t)} className={`px-3 py-2 rounded-lg text-sm transition-all ${filterType===t?'bg-matrix-500/10 text-matrix-500':'text-dark-200 hover:bg-dark-700'}`}>{t||'All'}</button>
        ))}</div>
      </div>
      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin"/></div> : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center"><Library className="w-12 h-12 text-dark-300 mx-auto mb-3"/><p className="text-dark-200">No saved content yet</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c,i)=>(
            <div key={c.id} className="glass-card-hover p-4 animate-fadeIn" style={{animationDelay:`${i*50}ms`}}>
              <div className="flex items-center justify-between mb-2">
                <span className="badge bg-matrix-500/10 text-matrix-500 capitalize">{c.type}</span>
                <div className="flex gap-1">
                  <button onClick={()=>copy(c.content)} className="p-1.5 rounded hover:bg-dark-700"><Copy className="w-3.5 h-3.5 text-dark-200"/></button>
                  <button onClick={()=>{setEditing(c.id);setForm({type:c.type,content:c.content,category:c.category||'',tags:c.tags?.map(t=>t.id)||[]});setShowModal(true)}} className="p-1.5 rounded hover:bg-dark-700"><Pencil className="w-3.5 h-3.5 text-dark-200"/></button>
                  <button onClick={async()=>{await api.delete(c.id);toast.success('Deleted');load();}} className="p-1.5 rounded hover:bg-dark-700"><Trash2 className="w-3.5 h-3.5 text-red-400"/></button>
                </div>
              </div>
              <p className="text-sm leading-relaxed mb-2 line-clamp-4">{c.content}</p>
              {c.category && <p className="text-xs text-dark-200">Category: {c.category}</p>}
              <div className="flex flex-wrap gap-1 mt-2">{c.tags?.map(t=><span key={t.id} className="badge text-[10px]" style={{backgroundColor:t.color+'20',color:t.color}}>{t.name}</span>)}</div>
            </div>
          ))}
        </div>
      )}
      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing?'Edit Content':'Add Content'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Type</label><select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} className="input-field">{TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></div>
            <div><label className="label">Category</label><input value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="input-field" placeholder="e.g. LinkedIn"/></div>
          </div>
          <div><label className="label">Content *</label><textarea value={form.content} onChange={e=>setForm({...form,content:e.target.value})} className="input-field h-32 resize-none" required/></div>
          <div><label className="label">Tags</label><div className="flex flex-wrap gap-2 mt-1">{tags.map(t=>(
            <button type="button" key={t.id} onClick={()=>setForm({...form,tags:form.tags.includes(t.id)?form.tags.filter(x=>x!==t.id):[...form.tags,t.id]})}
              className={`badge cursor-pointer ${form.tags.includes(t.id)?'ring-2 ring-offset-1 ring-offset-dark-800':'opacity-60'}`} style={{backgroundColor:t.color+'20',color:t.color}}>{t.name}</button>
          ))}</div></div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">{editing?'Update':'Save'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
