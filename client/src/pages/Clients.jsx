import { useState, useEffect } from 'react';
import { clients as api } from '../services/api';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2, ExternalLink, Users, TrendingUp, Search } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Clients() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name:'', linkedin_url:'', start_date:'', initial_followers:0, expect_growth:false, expect_engagement:false, expect_reach:false, notes:'' });
  const navigate = useNavigate();

  const load = () => api.getAll().then(r => { setList(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.update(editing, form); toast.success('Client updated'); }
      else { await api.create(form); toast.success('Client added'); }
      setShowModal(false); setEditing(null);
      setForm({ name:'', linkedin_url:'', start_date:'', initial_followers:0, expect_growth:false, expect_engagement:false, expect_reach:false, notes:'' });
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleEdit = (c) => {
    setEditing(c.id);
    setForm({ name:c.name, linkedin_url:c.linkedin_url||'', start_date:c.start_date?.split('T')[0]||'', initial_followers:c.initial_followers||0, expect_growth:c.expect_growth, expect_engagement:c.expect_engagement, expect_reach:c.expect_reach, notes:c.notes||'' });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this client and all their data?')) return;
    await api.delete(id); toast.success('Client deleted'); load();
  };

  const filtered = list.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Clients</h2>
        <div className="flex items-center gap-3">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300" /><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search clients..." className="input-field pl-9 w-64" /></div>
          <button onClick={()=>{setEditing(null);setForm({name:'',linkedin_url:'',start_date:'',initial_followers:0,expect_growth:false,expect_engagement:false,expect_reach:false,notes:''});setShowModal(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Client</button>
        </div>
      </div>

      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin"/></div> : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center"><Users className="w-12 h-12 text-dark-300 mx-auto mb-3"/><p className="text-dark-200">No clients yet. Add your first client to get started.</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <div key={c.id} className="glass-card-hover p-5 cursor-pointer animate-fadeIn" style={{animationDelay:`${i*60}ms`}} onClick={()=>navigate(`/analytics?client=${c.id}`)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-matrix-500/10 flex items-center justify-center"><span className="text-sm font-bold text-matrix-500">{c.name[0]}</span></div>
                  <div><h3 className="font-semibold">{c.name}</h3><p className="text-xs text-dark-200">{c.start_date ? new Date(c.start_date).toLocaleDateString() : 'No start date'}</p></div>
                </div>
                <div className="flex gap-1" onClick={e=>e.stopPropagation()}>
                  {c.linkedin_url && <a href={c.linkedin_url} target="_blank" rel="noreferrer" className="p-1.5 rounded hover:bg-dark-700"><ExternalLink className="w-3.5 h-3.5 text-blue-400"/></a>}
                  <button onClick={()=>handleEdit(c)} className="p-1.5 rounded hover:bg-dark-700"><Pencil className="w-3.5 h-3.5 text-dark-200"/></button>
                  <button onClick={()=>handleDelete(c.id)} className="p-1.5 rounded hover:bg-dark-700"><Trash2 className="w-3.5 h-3.5 text-red-400"/></button>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-dark-200">
                <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3"/>{c.current_followers || c.initial_followers || 0} followers</span>
                <span>{c.post_count || 0} posts</span>
                {c.pending_tasks > 0 && <span className="text-amber-400">{c.pending_tasks} tasks</span>}
              </div>
              <div className="flex gap-1.5 mt-3">
                {c.expect_growth && <span className="badge bg-emerald-500/10 text-emerald-400">Growth</span>}
                {c.expect_engagement && <span className="badge bg-blue-500/10 text-blue-400">Engagement</span>}
                {c.expect_reach && <span className="badge bg-purple-500/10 text-purple-400">Reach</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing ? 'Edit Client' : 'Add Client'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Client Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input-field" required/></div>
            <div><label className="label">LinkedIn URL</label><input value={form.linkedin_url} onChange={e=>setForm({...form,linkedin_url:e.target.value})} className="input-field" placeholder="https://linkedin.com/in/..."/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Start Date</label><input type="date" value={form.start_date} onChange={e=>setForm({...form,start_date:e.target.value})} className="input-field"/></div>
            <div><label className="label">Initial Followers</label><input type="number" value={form.initial_followers} onChange={e=>setForm({...form,initial_followers:parseInt(e.target.value)||0})} className="input-field"/></div>
          </div>
          <div><label className="label">Expectations</label>
            <div className="flex gap-4 mt-1">
              {[['expect_growth','Growth'],['expect_engagement','Engagement'],['expect_reach','Reach']].map(([k,l])=>(
                <label key={k} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form[k]} onChange={e=>setForm({...form,[k]:e.target.checked})} className="w-4 h-4 rounded border-dark-400 bg-dark-900 text-matrix-500 focus:ring-matrix-500"/>
                  <span className="text-sm">{l}</span>
                </label>
              ))}
            </div>
          </div>
          <div><label className="label">Notes</label><textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} className="input-field h-24 resize-none"/></div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add Client'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
