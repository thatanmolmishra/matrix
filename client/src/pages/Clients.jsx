import { useState, useEffect } from 'react';
import { clients as api } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useClient } from '../contexts/ClientContext';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2, ExternalLink, Users, TrendingUp, Search, AlertCircle, Camera, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function Clients() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ 
    name:'', linkedin_url:'', start_date:'', initial_followers:0, 
    expect_growth:false, expect_engagement:false, expect_reach:false, 
    notes:'', color: '#0a66c2', profile_picture: null, profile_picture_url: '' 
  });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const { refreshClients } = useClient();

  const load = () => api.getAll().then(r => { setList(r.data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.keys(form).forEach(key => {
      if (key === 'profile_picture' && form[key]) {
        fd.append('profile_picture', form[key]);
      } else if (key !== 'profile_picture') {
        fd.append(key, form[key]);
      }
    });

    try {
      if (editing) { await api.update(editing, fd); toast.success('Client updated'); }
      else { await api.create(fd); toast.success('Client added'); }
      setShowModal(false); setEditing(null);
      load();
      refreshClients();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleEdit = (c) => {
    setEditing(c.id);
    setForm({ 
      name:c.name, linkedin_url:c.linkedin_url||'', start_date:c.start_date?.split('T')[0]||'', 
      initial_followers:c.initial_followers||0, expect_growth:c.expect_growth, 
      expect_engagement:c.expect_engagement, expect_reach:c.expect_reach, 
      notes:c.notes||'', color: c.color || '#0a66c2', 
      profile_picture: null, profile_picture_url: c.profile_picture_url || '' 
    });
    setShowModal(true);
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(deleteConfirm);
      toast.success('Client record removed');
      setDeleteConfirm(null);
      load();
      refreshClients();
    } catch (err) { toast.error('Deletion failed'); }
  };

  const filtered = list.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary">Clients</h2>
          <p className="text-xs text-text-secondary mt-0.5">Manage your client relationships.</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-disabled" />
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search..." className="w-full sm:w-48 bg-white border border-black/10 rounded-lg py-1.5 pl-8 pr-3 text-xs font-medium text-text-primary shadow-sm outline-none focus:ring-1 focus:ring-linkedin-500/20" />
          </div>
          <button onClick={()=>{setEditing(null);setForm({name:'',linkedin_url:'',start_date:'',initial_followers:0,expect_growth:false,expect_engagement:false,expect_reach:false,notes:'',color:'#0a66c2',profile_picture:null,profile_picture_url:''});setShowModal(true)}} className="bg-[#0a66c2] text-white px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-[#004182] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"><Plus className="w-3.5 h-3.5"/>Add Client</button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-linkedin-500 border-t-transparent rounded-full animate-spin"/></div>
      ) : filtered.length === 0 ? (
        <div className="card p-20 text-center border-dashed border-2 bg-white/50">
          <Users className="w-16 h-16 text-text-disabled mx-auto mb-4 opacity-30"/>
          <p className="text-xl font-bold text-text-secondary">No clients found. Expand your network!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-black/5 shadow-sm hover:shadow-md hover:border-black/10 transition-all p-3 sm:p-4 flex gap-3 sm:gap-4 relative group">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl shadow-sm flex items-center justify-center overflow-hidden shrink-0" style={{ backgroundColor: c.color || '#0a66c2' }}>
                {c.profile_picture_url ? (
                  <img src={`http://localhost:3001${c.profile_picture_url}`} className="w-full h-full object-cover" alt={c.name} />
                ) : (
                  <span className="text-xl font-bold text-white uppercase">{c.name[0]}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-text-primary leading-tight truncate">{c.name}</h3>
                    <p className="text-[10px] sm:text-xs font-semibold text-text-disabled uppercase mt-0.5 tracking-wider">Joined {c.start_date ? format(new Date(c.start_date), 'MMM yyyy') : 'Recently'}</p>
                  </div>
                  <div className="flex gap-1 -mt-1 -mr-1">
                    {c.linkedin_url && <a href={c.linkedin_url.startsWith('http') ? c.linkedin_url : `https://${c.linkedin_url}`} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg hover:bg-linkedin-50 text-text-disabled hover:text-linkedin-600 transition-colors"><ExternalLink className="w-3.5 h-3.5"/></a>}
                    <button onClick={()=>handleEdit(c)} className="p-1.5 rounded-lg hover:bg-linkedin-50 text-text-disabled hover:text-linkedin-600 transition-colors"><Pencil className="w-3.5 h-3.5"/></button>
                    <button onClick={()=>setDeleteConfirm(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5"/></button>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[10px] sm:text-xs font-bold text-text-secondary mt-2">
                  <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-linkedin-600"/> {(c.current_followers || c.initial_followers || 0).toLocaleString()} reach</span>
                  <span className="flex items-center gap-1">• {c.post_count || 0} posts</span>
                </div>
                
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.expect_growth && <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-blue-50 text-blue-600 uppercase tracking-wider">Growth</span>}
                  {c.expect_engagement && <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-emerald-50 text-emerald-600 uppercase tracking-wider">Engagement</span>}
                  {c.expect_reach && <span className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-orange-50 text-orange-600 uppercase tracking-wider">Reach</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing ? 'Edit Workspace' : 'New Workspace'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="flex items-center gap-5 pb-4 border-b border-black/5">
            <div className="relative group">
              <div className="w-20 h-20 rounded-3xl bg-surface-100 border-2 border-dashed border-black/10 flex items-center justify-center overflow-hidden transition-all group-hover:border-linkedin-400">
                {form.profile_picture ? (
                   <img src={URL.createObjectURL(form.profile_picture)} className="w-full h-full object-cover" />
                ) : form.profile_picture_url ? (
                   <img src={`http://localhost:3001${form.profile_picture_url}`} className="w-full h-full object-cover" />
                ) : (
                   <User className="w-8 h-8 text-text-disabled" />
                )}
              </div>
              <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-white border border-black/5 shadow-lg rounded-2xl flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all">
                <Camera className="w-5 h-5 text-linkedin-600" />
                <input type="file" accept="image/*" onChange={e => setForm({...form, profile_picture: e.target.files[0]})} className="hidden" />
              </label>
            </div>
            <div className="flex-1 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-text-disabled uppercase tracking-widest ml-1">Workspace Theme Hexcode</label>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl shadow-sm border border-black/10" style={{ backgroundColor: form.color }}></div>
                  <input type="text" value={form.color} onChange={e=>{
                    let val = e.target.value;
                    if (!val.startsWith('#') && val.length > 0) val = '#' + val;
                    if (val.length > 7) val = val.substring(0, 7);
                    setForm({...form, color: val});
                  }} placeholder="#0A66C2" maxLength={7} className="flex-1 bg-surface-50 border-none rounded-2xl py-3 px-4 text-sm font-bold text-text-primary font-mono uppercase tracking-widest focus:ring-2 focus:ring-linkedin-500/20" required />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><label className="text-[10px] font-semibold text-text-disabled uppercase tracking-wider ml-1">Client Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-2.5 px-3 text-sm font-medium text-text-primary focus:ring-1 focus:ring-linkedin-500/20" placeholder="Enter name" required/></div>
            <div className="space-y-1.5"><label className="text-[10px] font-semibold text-text-disabled uppercase tracking-wider ml-1">LinkedIn URL</label><input value={form.linkedin_url} onChange={e=>setForm({...form,linkedin_url:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-2.5 px-3 text-sm font-medium text-text-primary focus:ring-1 focus:ring-linkedin-500/20" placeholder="https://linkedin.com/in/"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><label className="text-[10px] font-black text-text-disabled uppercase tracking-widest ml-1">Sequence Start</label><input type="date" value={form.start_date} onChange={e=>setForm({...form,start_date:e.target.value})} className="w-full bg-surface-50 border-none rounded-2xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-2 focus:ring-linkedin-500/20"/></div>
            <div className="space-y-1.5"><label className="text-[10px] font-black text-text-disabled uppercase tracking-widest ml-1">Initial Base REACH</label><input type="number" value={form.initial_followers} onChange={e=>setForm({...form,initial_followers:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-2xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-2 focus:ring-linkedin-500/20"/></div>
          </div>
          <div className="space-y-2"><label className="text-[10px] font-black text-text-disabled uppercase tracking-widest ml-1">Strategic Objectives</label>
            <div className="flex gap-4 mt-1 bg-surface-50/50 p-3 rounded-2xl border border-black/5">
              {[['expect_growth','Expansion'],['expect_engagement','Dialogue'],['expect_reach','Visibility']].map(([k,l])=>(
                <label key={k} className="flex items-center gap-2 cursor-pointer group">
                  <input type="checkbox" checked={form[k]} onChange={e=>setForm({...form,[k]:e.target.checked})} className="w-4 h-4 rounded-md border-black/10 text-linkedin-600 focus:ring-linkedin-500/20"/>
                  <span className="text-sm font-bold text-text-secondary group-hover:text-text-primary transition-colors">{l}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5">
            <button type="button" onClick={()=>setShowModal(false)} className="px-6 py-2 text-sm font-black text-text-secondary hover:text-text-primary transition-colors">CANCEL</button>
            <button type="submit" className="bg-[#191919] text-white px-8 py-2 rounded-xl text-sm font-black shadow-lg hover:bg-black/90 transition-all uppercase tracking-widest">{editing ? 'Save Settings' : 'Initialize Workspace'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Purge Workspace" size="sm">
        <div className="p-2">
          <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center mx-auto mb-6"><AlertCircle className="w-8 h-8 text-red-500" /></div>
          <h3 className="text-xl font-black text-text-primary text-center">Wipe this workspace?</h3>
          <p className="text-sm text-text-secondary text-center mt-2 font-medium">All historical sequences, telemetry, and assets will be purged. Irreversible.</p>
          <div className="flex flex-col gap-3 mt-8">
            <button onClick={executeDelete} className="w-full bg-red-500 text-white py-4 rounded-2xl font-black shadow-xl uppercase tracking-widest text-xs">Purge Client</button>
            <button onClick={() => setDeleteConfirm(null)} className="w-full py-4 text-xs font-black text-text-secondary uppercase tracking-widest">Abort</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
