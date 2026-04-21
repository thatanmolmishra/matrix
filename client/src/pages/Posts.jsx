import { useState, useEffect } from 'react';
import { posts as api, clients as clientsApi, tags as tagsApi } from '../services/api';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2, Image, Send, Clock, FileText, Filter, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STATUS_COLORS = { draft:'bg-gray-500/10 text-gray-400', scheduled:'bg-blue-500/10 text-blue-400', posted:'bg-emerald-500/10 text-emerald-400' };

export default function Posts() {
  const [list, setList] = useState([]);
  const [clients, setClients] = useState([]);
  const [tagList, setTagList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [filterClient, setFilterClient] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ client_id:'', caption:'', scheduled_date:'', status:'draft', tags:[], media:null });

  const load = () => {
    const params = {};
    if (filterClient) params.client_id = filterClient;
    if (filterStatus) params.status = filterStatus;
    api.getAll(params).then(r => { setList(r.data); setLoading(false); });
  };
  useEffect(() => { load(); clientsApi.getAll().then(r=>setClients(r.data)); tagsApi.getAll().then(r=>setTagList(r.data)); }, []);
  useEffect(() => { load(); }, [filterClient, filterStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('client_id', form.client_id);
    fd.append('caption', form.caption);
    fd.append('scheduled_date', form.scheduled_date);
    fd.append('status', form.status);
    fd.append('tags', JSON.stringify(form.tags));
    if (form.media) fd.append('media', form.media);
    try {
      if (editing) { await api.update(editing, fd); toast.success('Post updated'); }
      else { await api.create(fd); toast.success('Post created'); }
      setShowModal(false); setEditing(null); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleEdit = (p) => {
    setEditing(p.id);
    setForm({ client_id:p.client_id, caption:p.caption||'', scheduled_date:p.scheduled_date?.split('T')[0]||'', status:p.status, tags:p.tags?.map(t=>t.id)||[], media:null });
    setShowModal(true);
  };

  const markPosted = async (id) => {
    const fd = new FormData();
    const post = list.find(p=>p.id===id);
    fd.append('client_id', post.client_id);
    fd.append('caption', post.caption);
    fd.append('scheduled_date', post.scheduled_date);
    fd.append('status', 'posted');
    fd.append('tags', JSON.stringify(post.tags?.map(t=>t.id)||[]));
    await api.update(id, fd);
    toast.success('Marked as posted');
    load();
  };

  const filtered = list.filter(p => (p.caption||'').toLowerCase().includes(search.toLowerCase()) || (p.client_name||'').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Posts</h2>
        <button onClick={()=>{setEditing(null);setForm({client_id:'',caption:'',scheduled_date:'',status:'draft',tags:[],media:null});setShowModal(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Create Post</button>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300"/><input value={search} onChange={e=>setSearch(e.target.value)} className="input-field pl-9" placeholder="Search posts..."/></div>
        <select value={filterClient} onChange={e=>setFilterClient(e.target.value)} className="input-field w-48"><option value="">All Clients</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="input-field w-40"><option value="">All Status</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="posted">Posted</option></select>
      </div>

      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin"/></div> : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center"><FileText className="w-12 h-12 text-dark-300 mx-auto mb-3"/><p className="text-dark-200">No posts yet</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p,i) => (
            <div key={p.id} className="glass-card-hover p-4 flex items-center gap-4 animate-fadeIn" style={{animationDelay:`${i*40}ms`}}>
              {p.media_url ? <img src={`http://localhost:3001${p.media_url}`} className="w-16 h-16 rounded-lg object-cover shrink-0 border border-white/[0.06]"/> : <div className="w-16 h-16 rounded-lg bg-dark-700 flex items-center justify-center shrink-0"><Image className="w-6 h-6 text-dark-300"/></div>}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-matrix-500">{p.client_name}</span>
                  <span className={`badge ${STATUS_COLORS[p.status]}`}>{p.status}</span>
                </div>
                <p className="text-sm truncate">{p.caption || 'No caption'}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {p.scheduled_date && <span className="text-xs text-dark-200 flex items-center gap-1"><Clock className="w-3 h-3"/>{format(new Date(p.scheduled_date),'MMM d, yyyy')}</span>}
                  {p.tags?.map(t=><span key={t.id} className="badge text-[10px]" style={{backgroundColor:t.color+'20',color:t.color}}>{t.name}</span>)}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {p.status !== 'posted' && <button onClick={()=>markPosted(p.id)} className="p-2 rounded-lg hover:bg-emerald-500/10 text-emerald-400" title="Mark as posted"><Send className="w-4 h-4"/></button>}
                <button onClick={()=>handleEdit(p)} className="p-2 rounded-lg hover:bg-dark-700"><Pencil className="w-4 h-4 text-dark-200"/></button>
                <button onClick={async()=>{if(confirm('Delete?')){await api.delete(p.id);toast.success('Deleted');load();}}} className="p-2 rounded-lg hover:bg-dark-700"><Trash2 className="w-4 h-4 text-red-400"/></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing?'Edit Post':'Create Post'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Client *</label><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} className="input-field" required><option value="">Select client</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Caption</label><textarea value={form.caption} onChange={e=>setForm({...form,caption:e.target.value})} className="input-field h-32 resize-none" placeholder="Write your post caption..."/></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Schedule Date</label><input type="date" value={form.scheduled_date} onChange={e=>setForm({...form,scheduled_date:e.target.value})} className="input-field"/></div>
            <div><label className="label">Status</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} className="input-field"><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="posted">Posted</option></select></div>
          </div>
          <div><label className="label">Media</label><input type="file" accept="image/*,video/*" onChange={e=>setForm({...form,media:e.target.files[0]})} className="input-field text-sm file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-matrix-500/10 file:text-matrix-500 file:text-sm file:cursor-pointer"/></div>
          <div><label className="label">Tags</label>
            <div className="flex flex-wrap gap-2 mt-1">{tagList.map(t=>(
              <button type="button" key={t.id} onClick={()=>setForm({...form,tags:form.tags.includes(t.id)?form.tags.filter(x=>x!==t.id):[...form.tags,t.id]})}
                className={`badge cursor-pointer transition-all ${form.tags.includes(t.id)?'ring-2 ring-offset-1 ring-offset-dark-800':'opacity-60 hover:opacity-100'}`}
                style={{backgroundColor:t.color+'20',color:t.color,ringColor:t.color}}>{t.name}</button>
            ))}</div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editing?'Update':'Create Post'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
