import { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { posts as api, clients as clientsApi } from '../services/api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

const STATUS_COLORS = { draft:'#71717a', scheduled:'#3b82f6', posted:'#10b981' };

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [form, setForm] = useState({ client_id:'', caption:'', status:'scheduled' });

  const load = () => {
    api.getAll().then(r => {
      setEvents(r.data.filter(p=>p.scheduled_date).map(p => ({
        id: p.id, title: `${p.client_name}: ${(p.caption||'').substring(0,30)}`, date: p.scheduled_date.split('T')[0],
        backgroundColor: STATUS_COLORS[p.status]+'20', borderColor: STATUS_COLORS[p.status], textColor: STATUS_COLORS[p.status],
        extendedProps: { status: p.status, client_name: p.client_name, caption: p.caption }
      })));
    });
  };
  useEffect(() => { load(); clientsApi.getAll().then(r=>setClients(r.data)); }, []);

  const handleDateClick = (info) => {
    setSelectedDate(info.dateStr);
    setForm({ client_id:'', caption:'', status:'scheduled' });
    setShowModal(true);
  };

  const handleEventDrop = async (info) => {
    const fd = new FormData();
    const post = (await api.get(info.event.id)).data;
    fd.append('client_id', post.client_id);
    fd.append('caption', post.caption || '');
    fd.append('scheduled_date', info.event.startStr);
    fd.append('status', post.status);
    fd.append('tags', JSON.stringify(post.tags?.map(t=>t.id)||[]));
    await api.update(info.event.id, fd);
    toast.success('Post rescheduled');
    load();
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('client_id', form.client_id);
    fd.append('caption', form.caption);
    fd.append('scheduled_date', selectedDate);
    fd.append('status', form.status);
    fd.append('tags', '[]');
    await api.create(fd);
    toast.success('Post scheduled');
    setShowModal(false);
    load();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Content Calendar</h2>
        <div className="flex gap-3">
          <div className="flex items-center gap-4 text-xs">
            {Object.entries(STATUS_COLORS).map(([s,c])=>(<div key={s} className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:c}}/><span className="text-dark-200 capitalize">{s}</span></div>))}
          </div>
        </div>
      </div>
      <div className="glass-card p-4 calendar-container">
        <style>{`
          .fc{--fc-border-color:rgba(255,255,255,0.06);--fc-button-bg-color:#1a1a2e;--fc-button-border-color:rgba(255,255,255,0.06);--fc-button-hover-bg-color:#27272a;--fc-button-hover-border-color:rgba(0,255,65,0.3);--fc-button-active-bg-color:rgba(0,255,65,0.1);--fc-button-active-border-color:#00ff41;--fc-today-bg-color:rgba(0,255,65,0.05);--fc-page-bg-color:transparent;--fc-neutral-bg-color:transparent;--fc-event-border-color:transparent;font-family:Inter,sans-serif}
          .fc .fc-toolbar-title{font-size:1.2rem;font-weight:700;color:#e4e4e7}
          .fc .fc-button{font-size:0.8rem;padding:6px 12px;border-radius:8px;font-weight:500;color:#e4e4e7;text-transform:capitalize}
          .fc .fc-button-active{color:#00ff41!important}
          .fc .fc-col-header-cell{padding:8px 0;font-size:0.75rem;font-weight:600;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.05em}
          .fc .fc-daygrid-day{cursor:pointer;transition:background 0.2s}
          .fc .fc-daygrid-day:hover{background:rgba(0,255,65,0.03)!important}
          .fc .fc-daygrid-day-number{font-size:0.8rem;color:#a1a1aa;padding:6px 8px}
          .fc .fc-event{font-size:0.7rem;padding:2px 6px;border-radius:4px;margin:1px 2px;border-left:3px solid}
          .fc .fc-day-today .fc-daygrid-day-number{color:#00ff41;font-weight:700}
          .fc .fc-scrollgrid{border:none!important}
          .fc th,.fc td{border-color:rgba(255,255,255,0.04)!important}
        `}</style>
        <FullCalendar plugins={[dayGridPlugin,timeGridPlugin,interactionPlugin]} initialView="dayGridMonth"
          headerToolbar={{left:'prev,next today',center:'title',right:'dayGridMonth,timeGridWeek'}}
          events={events} dateClick={handleDateClick} editable={true} eventDrop={handleEventDrop}
          height="auto" dayMaxEvents={3} />
      </div>
      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={`Schedule Post — ${selectedDate}`}>
        <form onSubmit={handleQuickAdd} className="space-y-4">
          <div><label className="label">Client *</label><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} className="input-field" required><option value="">Select</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Caption</label><textarea value={form.caption} onChange={e=>setForm({...form,caption:e.target.value})} className="input-field h-24 resize-none"/></div>
          <div><label className="label">Status</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} className="input-field"><option value="draft">Draft</option><option value="scheduled">Scheduled</option></select></div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Schedule</button></div>
        </form>
      </Modal>
    </div>
  );
}
