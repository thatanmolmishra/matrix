import { useState, useEffect } from 'react';
import { tags as api } from '../services/api';
import Modal from '../components/Modal';
import { Plus, Trash2, Tag, Hash, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Tags() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name:'', color:'#0a66c2' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const load = () => api.getAll().then(r=>{setList(r.data);setLoading(false)});
  useEffect(()=>{load()},[]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try { 
      await api.create(form); 
      toast.success('Label created'); 
      setShowModal(false); 
      load(); 
    } catch(err) { 
      toast.error(err.response?.data?.error||'Creation failed'); 
    }
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(deleteConfirm);
      toast.success('Label removed');
      setDeleteConfirm(null);
      load();
    } catch (err) {
      toast.error('Deletion failed');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-text-primary tracking-tight">Labels</h2>
          <p className="text-sm text-text-secondary mt-1">Categorize your posts for deeper insights.</p>
        </div>
        <button onClick={()=>{setForm({name:'',color:'#0a66c2'});setShowModal(true)}} className="bg-[#0a66c2] text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-linkedin-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2">
          <Plus className="w-4 h-4"/>New Label
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-linkedin-500 border-t-transparent rounded-full animate-spin"/></div>
      ) : list.length === 0 ? (
        <div className="card p-20 text-center border-dashed border-2 bg-white/50">
          <Tag className="w-16 h-16 text-text-disabled mx-auto mb-4 opacity-30"/>
          <p className="text-xl font-bold text-text-secondary">No labels defined yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {list.map((t,i)=>(
            <div key={t.id} className="group bg-white rounded-3xl border border-black/[0.08] p-5 flex items-center justify-between shadow-sm hover:shadow-xl transition-all duration-500 animate-fadeIn" style={{animationDelay:`${i*50}ms`}}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-black/5" style={{backgroundColor:t.color+'15'}}>
                  <Hash className="w-6 h-6" style={{color:t.color}}/>
                </div>
                <div>
                  <p className="font-black text-text-primary text-base leading-tight">{t.name}</p>
                  <p className="text-[10px] font-bold text-text-disabled uppercase mt-1 tracking-widest">{t.post_count||0} posts</p>
                </div>
              </div>
              <button 
                onClick={() => setDeleteConfirm(t.id)} 
                className="p-3 rounded-xl hover:bg-red-50 text-text-disabled hover:text-red-500 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title="Create New Label" size="sm">
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 pb-1">
          <div className="space-y-1 px-1">
            <label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Label Name *</label>
            <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20" placeholder="e.g. Hiring, Tech Tips" required/>
          </div>
          <div className="space-y-1 px-1">
            <label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Theme Color</label>
            <div className="flex items-center gap-4 p-3 bg-surface-50 rounded-xl border border-black/[0.03]">
              <input type="color" value={form.color} onChange={e=>setForm({...form,color:e.target.value})} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"/>
              <span className="text-sm font-black text-text-primary font-mono tracking-widest">{form.color.toUpperCase()}</span>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5">
            <button type="button" onClick={()=>setShowModal(false)} className="px-6 py-2 text-[10px] font-black text-text-secondary hover:text-text-primary transition-colors">CANCEL</button>
            <button type="submit" className="bg-[#191919] text-white px-8 py-2 rounded-xl text-[10px] font-black shadow-lg hover:bg-black/90 transition-all uppercase tracking-widest">Create Label</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Label" size="sm">
        <div className="p-2">
          <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-black text-text-primary text-center">Delete this label?</h3>
          <p className="text-sm text-text-secondary text-center mt-2 font-medium">This will remove the label from all associated posts. This action is irreversible.</p>
          <div className="flex flex-col gap-3 mt-8">
            <button onClick={executeDelete} className="w-full bg-red-500 text-white py-4 rounded-2xl font-black shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all uppercase tracking-widest text-xs">Delete Label</button>
            <button onClick={() => setDeleteConfirm(null)} className="w-full py-4 text-xs font-black text-text-secondary hover:text-text-primary transition-colors uppercase tracking-widest">Keep It</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
