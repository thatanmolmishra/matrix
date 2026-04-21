import { useState, useEffect } from 'react';
import { tasks as api, clients as clientsApi } from '../services/api';
import Modal from '../components/Modal';
import { Plus, CheckCircle2, Circle, Clock, Trash2, ListTodo, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, isPast, isToday } from 'date-fns';

const STATUS_ICONS = { todo: Circle, in_progress: Clock, complete: CheckCircle2 };
const STATUS_COLORS = { todo:'text-dark-200', in_progress:'text-blue-400', complete:'text-emerald-400' };
const PRIORITY_LABELS = { 0:'Low', 1:'Medium', 2:'High' };
const PRIORITY_COLORS = { 0:'text-dark-200', 1:'text-amber-400', 2:'text-red-400' };

export default function Tasks() {
  const [list, setList] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filterClient, setFilterClient] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({ client_id:'', title:'', description:'', deadline:'', priority:0 });

  const load = () => { const p = {}; if(filterClient)p.client_id=filterClient; if(filterStatus)p.status=filterStatus; api.getAll(p).then(r=>{setList(r.data);setLoading(false)}); };
  useEffect(()=>{load();clientsApi.getAll().then(r=>setClients(r.data))},[]);
  useEffect(()=>{load()},[filterClient,filterStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if(editing) await api.update(editing,{...form,status:list.find(t=>t.id===editing)?.status||'todo'});
      else await api.create(form);
      toast.success(editing?'Updated':'Created');
      setShowModal(false);setEditing(null);load();
    } catch(err){toast.error('Failed');}
  };

  const toggleStatus = async (task) => {
    const next = task.status==='todo'?'in_progress':task.status==='in_progress'?'complete':'todo';
    await api.update(task.id,{...task,status:next});
    toast.success(`Marked as ${next.replace('_',' ')}`);
    load();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Tasks</h2>
        <button onClick={()=>{setEditing(null);setForm({client_id:'',title:'',description:'',deadline:'',priority:0});setShowModal(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Task</button>
      </div>
      <div className="flex gap-3">
        <select value={filterClient} onChange={e=>setFilterClient(e.target.value)} className="input-field w-48"><option value="">All Clients</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="input-field w-40"><option value="">All Status</option><option value="todo">To Do</option><option value="in_progress">In Progress</option><option value="complete">Complete</option></select>
      </div>
      {loading?<div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin"/></div>:list.length===0?(
        <div className="glass-card p-12 text-center"><ListTodo className="w-12 h-12 text-dark-300 mx-auto mb-3"/><p className="text-dark-200">No tasks yet</p></div>
      ):(
        <div className="space-y-2">
          {list.map((t,i)=>{
            const Icon = STATUS_ICONS[t.status]||Circle;
            const overdue = t.deadline && isPast(new Date(t.deadline)) && t.status!=='complete' && !isToday(new Date(t.deadline));
            return (
            <div key={t.id} className={`glass-card-hover p-4 flex items-center gap-4 animate-fadeIn ${t.status==='complete'?'opacity-60':''}`} style={{animationDelay:`${i*40}ms`}}>
              <button onClick={()=>toggleStatus(t)} className="shrink-0"><Icon className={`w-5 h-5 ${STATUS_COLORS[t.status]} transition-colors`}/></button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${t.status==='complete'?'line-through text-dark-300':''}`}>{t.title}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-dark-200">
                  <span>{t.client_name}</span>
                  {t.deadline && <span className={`flex items-center gap-1 ${overdue?'text-red-400':''}`}>{overdue&&<AlertTriangle className="w-3 h-3"/>}{format(new Date(t.deadline),'MMM d')}</span>}
                  <span className={PRIORITY_COLORS[t.priority]}>{PRIORITY_LABELS[t.priority]}</span>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={()=>{setEditing(t.id);setForm({client_id:t.client_id,title:t.title,description:t.description||'',deadline:t.deadline?.split('T')[0]||'',priority:t.priority});setShowModal(true)}} className="p-2 rounded-lg hover:bg-dark-700 text-dark-200 text-xs">Edit</button>
                <button onClick={async()=>{await api.delete(t.id);toast.success('Deleted');load();}} className="p-2 rounded-lg hover:bg-dark-700"><Trash2 className="w-4 h-4 text-red-400"/></button>
              </div>
            </div>
          );})}
        </div>
      )}
      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={editing?'Edit Task':'Add Task'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Client *</label><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} className="input-field" required><option value="">Select</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Title *</label><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="input-field" required/></div>
          <div><label className="label">Description</label><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="input-field h-20 resize-none"/></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Deadline</label><input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})} className="input-field"/></div>
            <div><label className="label">Priority</label><select value={form.priority} onChange={e=>setForm({...form,priority:parseInt(e.target.value)})} className="input-field"><option value={0}>Low</option><option value={1}>Medium</option><option value={2}>High</option></select></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">{editing?'Update':'Create'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
