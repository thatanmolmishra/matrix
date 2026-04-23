import { useState, useEffect } from 'react';
import { tasks as api, clients as clientsApi } from '../services/api';
import { useClient } from '../contexts/ClientContext';
import Modal from '../components/Modal';
import { 
  Plus, CheckCircle2, Circle, Clock, Trash2, ListTodo, 
  AlertTriangle, AlertCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format, isPast, isToday } from 'date-fns';

const STATUS_ICONS = { todo: Circle, in_progress: Clock, complete: CheckCircle2 };
const STATUS_COLORS = { todo:'text-text-secondary', in_progress:'text-linkedin-500', complete:'text-emerald-500' };
const PRIORITY_LABELS = { 0:'Low', 1:'Medium', 2:'High' };
const PRIORITY_COLORS = { 0:'bg-surface-100 text-text-secondary', 1:'bg-orange-50 text-orange-600 border border-orange-200', 2:'bg-red-50 text-red-600 border border-red-200' };

export default function Tasks() {
  const [list, setList] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ client_id:'', title:'', description:'', deadline:'', priority:0 });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const { selectedClientId } = useClient();

  const load = () => { 
    const p = {}; 
    if(selectedClientId)p.client_id=selectedClientId; 
    if(filterStatus)p.status=filterStatus; 
    api.getAll(p).then(r=>{setList(r.data);setLoading(false)}); 
  };
  
  useEffect(()=>{clientsApi.getAll().then(r=>setClients(r.data))},[]);
  useEffect(()=>{load()},[selectedClientId,filterStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submission = { ...form };
      if (!submission.deadline) submission.deadline = null; // Fix date parsing issue
      if(editing) await api.update(editing,{...submission,status:list.find(t=>t.id===editing)?.status||'todo'});
      else await api.create(submission);
      toast.success(editing?'Task updated':'New task created');
      setShowModal(false);setEditing(null);load();
    } catch(err){toast.error('Failed to sync task');}
  };

  const toggleStatus = async (task) => {
    const next = task.status==='todo'?'in_progress':task.status==='in_progress'?'complete':'todo';
    await api.update(task.id,{...task,status:next});
    toast.success(`Task marked as ${next.replace('_',' ')}`);
    load();
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(deleteConfirm);
      toast.success('Task removed');
      setDeleteConfirm(null);
      load();
    } catch (err) {
      toast.error('Deletion failed');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary">Tasks</h2>
          <p className="text-xs text-text-secondary mt-0.5">Track your workflow and milestones.</p>
        </div>
        <button onClick={()=>{setEditing(null);setForm({client_id:selectedClientId||'',title:'',description:'',deadline:'',priority:0});setShowModal(true)}} className="bg-[#0a66c2] text-white px-4 py-2 rounded-full text-xs font-semibold hover:bg-[#004182] transition-all flex items-center gap-1.5 self-start sm:self-auto">
          <Plus className="w-3.5 h-3.5"/>Add Task
        </button>
      </div>

      <div className="flex items-center gap-1 p-0.5 bg-surface-100 rounded-xl overflow-x-auto hide-scrollbar w-full sm:w-fit">
        {['','todo','in_progress','complete'].map(s => (
          <button key={s} onClick={()=>setFilterStatus(s)} className={`px-3 sm:px-4 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${filterStatus===s ? 'bg-white text-linkedin-600 shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
            {s ? s.replace('_',' ') : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-linkedin-500 border-t-transparent rounded-full animate-spin"/></div>
      ) : list.length === 0 ? (
        <div className="card p-20 text-center border-dashed border-2 bg-white/50">
          <ListTodo className="w-16 h-16 text-text-disabled mx-auto mb-4 opacity-30"/>
          <p className="text-xl font-bold text-text-secondary">Everything is done! No tasks recorded.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((t,i)=>{
            const Icon = STATUS_ICONS[t.status]||Circle;
            const overdue = t.deadline && isPast(new Date(t.deadline)) && t.status!=='complete' && !isToday(new Date(t.deadline));
            return (
              <div key={t.id} className={`group bg-white rounded-xl border border-black/[0.06] p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 shadow-sm hover:shadow-md transition-all animate-fadeIn ${t.status==='complete'?'bg-surface-50/50 opacity-80':''}`} style={{animationDelay:`${i*40}ms`}}>
                <button onClick={()=>toggleStatus(t)} className="shrink-0">
                  <Icon className={`w-6 h-6 sm:w-8 sm:h-8 ${STATUS_COLORS[t.status]} transition-all hover:scale-110`}/>
                </button>
                
                <div className="flex-1 min-w-0">
                  <p className={`text-sm sm:text-base font-semibold text-text-primary leading-tight ${t.status==='complete'?'line-through opacity-50':''}`}>{t.title}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-[10px] sm:text-xs font-semibold text-linkedin-600 bg-linkedin-50 px-2 py-0.5 rounded-md">{t.client_name}</span>
                    {t.deadline && (
                      <span className={`flex items-center gap-1 text-[10px] sm:text-xs font-medium ${overdue?'text-red-500':'text-text-disabled'}`}>
                        {overdue && <AlertTriangle className="w-3 h-3"/>}
                        {format(new Date(t.deadline), 'MMM d')}
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-semibold ${PRIORITY_COLORS[t.priority]}`}>
                      {PRIORITY_LABELS[t.priority]}
                    </span>
                  </div>
                  {t.description && <p className="text-xs text-text-secondary mt-1.5 line-clamp-1">{t.description}</p>}
                </div>

                <div className="flex items-center gap-1 shrink-0 w-full sm:w-auto justify-end sm:border-l border-black/5 sm:pl-4">
                  <button onClick={()=>{setEditing(t.id);setForm({client_id:t.client_id,title:t.title,description:t.description||'',deadline:t.deadline?.split('T')[0]||'',priority:t.priority});setShowModal(true)}} className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-secondary hover:bg-surface-50 hover:text-text-primary transition-all">Edit</button>
                  <button onClick={()=>setDeleteConfirm(t.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing?'Edit Task':'New Milestone'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 pb-1">
          <div className="space-y-1 px-1">
            <label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Target Workspace *</label>
            <select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20" required>
              <option value="">Select client...</option>
              {clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-1 px-1">
            <label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Task Title *</label>
            <input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20" placeholder="What needs to be done?" required/>
          </div>
          <div className="space-y-1 px-1">
            <label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Brief Description</label>
            <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20 h-20 resize-none" placeholder="Add more details..."/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Target Date</label><input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20"/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Urgency</label><select value={form.priority} onChange={e=>setForm({...form,priority:parseInt(e.target.value)})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary focus:ring-1 focus:ring-linkedin-500/20"><option value={0}>Low Priority</option><option value={1}>Medium Priority</option><option value={2}>High Priority</option></select></div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5">
            <button type="button" onClick={()=>setShowModal(false)} className="px-6 py-2 text-[10px] font-black text-text-secondary hover:text-text-primary transition-colors">CANCEL</button>
            <button type="submit" className="bg-[#191919] text-white px-8 py-2 rounded-xl text-[10px] font-black shadow-lg hover:bg-black/90 transition-all uppercase tracking-widest">{editing?'Save Milestone':'Create Milestone'}</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Task" size="sm">
        <div className="p-2">
          <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-black text-text-primary text-center">Remove this task?</h3>
          <p className="text-sm text-text-secondary text-center mt-2 font-medium">This will permanently remove the task from your board. This cannot be undone.</p>
          <div className="flex flex-col gap-3 mt-8">
            <button onClick={executeDelete} className="w-full bg-red-500 text-white py-4 rounded-2xl font-black shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all uppercase tracking-widest text-xs">Delete Milestone</button>
            <button onClick={() => setDeleteConfirm(null)} className="w-full py-4 text-xs font-black text-text-secondary hover:text-text-primary transition-colors uppercase tracking-widest">Keep It</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
