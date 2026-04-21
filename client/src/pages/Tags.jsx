import { useState, useEffect } from 'react';
import { tags as api } from '../services/api';
import Modal from '../components/Modal';
import { Plus, Trash2, Tag } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Tags() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name:'', color:'#00ff41' });

  const load = () => api.getAll().then(r=>{setList(r.data);setLoading(false)});
  useEffect(()=>{load()},[]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try { await api.create(form); toast.success('Tag created'); setShowModal(false); load(); }
    catch(err) { toast.error(err.response?.data?.error||'Failed'); }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Tags</h2>
        <button onClick={()=>{setForm({name:'',color:'#00ff41'});setShowModal(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Tag</button>
      </div>
      {loading?<div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin"/></div>:(
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {list.map((t,i)=>(
            <div key={t.id} className="glass-card-hover p-4 flex items-center justify-between animate-fadeIn" style={{animationDelay:`${i*50}ms`}}>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full" style={{backgroundColor:t.color}}/>
                <div><p className="font-medium">{t.name}</p><p className="text-xs text-dark-200">{t.post_count||0} posts</p></div>
              </div>
              <button onClick={async()=>{if(confirm('Delete tag?')){await api.delete(t.id);toast.success('Deleted');load()}}} className="p-1.5 rounded hover:bg-dark-700"><Trash2 className="w-4 h-4 text-red-400"/></button>
            </div>
          ))}
        </div>
      )}
      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title="Add Tag">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Name *</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input-field" required/></div>
          <div><label className="label">Color</label><div className="flex items-center gap-3"><input type="color" value={form.color} onChange={e=>setForm({...form,color:e.target.value})} className="w-10 h-10 rounded cursor-pointer bg-transparent border-0"/><span className="text-sm text-dark-200">{form.color}</span></div></div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Create Tag</button></div>
        </form>
      </Modal>
    </div>
  );
}
