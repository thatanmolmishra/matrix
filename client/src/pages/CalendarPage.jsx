import { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { posts as api, clients as clientsApi } from '../services/api';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

const STATUS_COLORS = { draft:'#71717a', scheduled:'#0a66c2', posted:'#059669' };

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [form, setForm] = useState({ client_id:'', caption:'', status:'scheduled' });
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [recurringDay, setRecurringDay] = useState(0);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const load = () => {
    // Calendar always shows ALL clients (no client filter)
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
    setIsRecurring(false);
    setRecurringEndDate('');
    
    // Auto-select the day of the week they clicked on
    const [y, m, d] = info.dateStr.split('-');
    setRecurringDay(new Date(y, m - 1, d).getDay());
    
    setShowModal(true);
  };

  const handleEventClick = (info) => {
    setViewingEvent(info.event);
    setShowViewModal(true);
  };

  const handleDeleteEvent = async () => {
    if (!viewingEvent) return;
    try {
      await api.delete(viewingEvent.id);
      toast.success('Scheduled post stripped');
      setShowViewModal(false);
      load();
    } catch(err) { toast.error('Failed to erase event'); }
  };

  const handleEventDrop = async (info) => {
    const fd = new FormData();
    const post = (await api.get(info.event.id)).data;
    fd.append('client_id', post.client_id);
    fd.append('caption', post.caption || '');
    fd.append('scheduled_date', info.event.startStr);
    fd.append('status', post.status);
    fd.append('tags', JSON.stringify(post.tags?.map(t=>t.id)||[]));
    if (post.media) {
      fd.append('existing_media', JSON.stringify(post.media.map(m=>m.id)));
    } else {
      fd.append('existing_media', JSON.stringify([]));
    }
    await api.update(info.event.id, fd);
    toast.success('Post rescheduled');
    load();
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (isRecurring && !recurringEndDate) return toast.error('Set an end threshold');

    const [y, m, d] = selectedDate.split('-');
    const loopDate = new Date(y, m - 1, d);
    const endParts = isRecurring ? recurringEndDate.split('-') : [y, m, d];
    const endDateObj = new Date(endParts[0], endParts[1] - 1, endParts[2]);

    if (endDateObj < loopDate) return toast.error('Threshold must be after start');

    const promises = [];
    
    // Standard safety horizon cap of 365 days max loop
    const maxSafety = new Date(loopDate);
    maxSafety.setDate(maxSafety.getDate() + 365);
    const finalEnd = endDateObj > maxSafety ? maxSafety : endDateObj;

    while (loopDate <= finalEnd) {
      if (!isRecurring || loopDate.getDay() === parseInt(recurringDay)) {
        const fd = new FormData();
        fd.append('client_id', form.client_id);
        fd.append('caption', form.caption);
        const loopStr = loopDate.getFullYear() + '-' + String(loopDate.getMonth()+1).padStart(2,'0') + '-' + String(loopDate.getDate()).padStart(2,'0');
        fd.append('scheduled_date', loopStr);
        fd.append('status', form.status);
        fd.append('tags', '[]');
        promises.push(api.create(fd));
      }
      loopDate.setDate(loopDate.getDate() + 1);
    }

    if (promises.length === 0) return toast.error('No matching valid days found');

    try {
      await Promise.all(promises);
      toast.success(`${promises.length} post(s) encoded`);
      setShowModal(false);
      load();
    } catch(err) {
      toast.error('Partial network write failure');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-text-primary">Content Calendar</h2>
        <div className="flex gap-3">
          <div className="flex items-center flex-wrap gap-2 sm:gap-4 text-xs">
            {Object.entries(STATUS_COLORS).map(([s,c])=>(<div key={s} className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:c}}/><span className="text-text-secondary capitalize">{s}</span></div>))}
          </div>
        </div>
      </div>
      <div className="card p-1 sm:p-4 bg-white">
        <FullCalendar plugins={[dayGridPlugin,timeGridPlugin,interactionPlugin]} initialView="dayGridMonth"
          headerToolbar={{
            left: window.innerWidth < 640 ? 'prev,next' : 'prev,next today',
            center: 'title',
            right: window.innerWidth < 640 ? 'today' : 'dayGridMonth,timeGridWeek'
          }}
          events={events} dateClick={handleDateClick} eventClick={handleEventClick} editable={true} eventDrop={handleEventDrop}
          contentHeight="auto" dayMaxEvents={window.innerWidth < 640 ? 1 : 3} />
      </div>
      <Modal isOpen={showModal} onClose={()=>setShowModal(false)} title={`Schedule Post — ${selectedDate}`}>
        <form onSubmit={handleQuickAdd} className="space-y-4">
          <div><label className="label">Client *</label><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})} className="input-field" required><option value="">Select</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Caption</label><textarea value={form.caption} onChange={e=>setForm({...form,caption:e.target.value})} className="input-field h-24 resize-none" placeholder="What do you want to talk about?"/></div>
          <div><label className="label">Status</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} className="input-field"><option value="draft">Draft</option><option value="scheduled">Scheduled</option></select></div>
          
          <div className="pt-2 border-t border-black/5">
             <label className="flex items-center gap-3 cursor-pointer mb-2">
                <input type="checkbox" checked={isRecurring} onChange={e=>setIsRecurring(e.target.checked)} className="w-5 h-5 rounded border-black/20 focus:ring-0 checked:bg-linkedin-600" />
                <span className="text-sm font-black text-text-primary uppercase tracking-widest">Enable Macro Recurrence</span>
             </label>
             
             {isRecurring && (
               <div className="grid grid-cols-2 gap-4 bg-surface-50 p-4 rounded-xl mt-3 border border-black/5 animate-fadeIn">
                 <div>
                   <label className="label">Executes Each</label>
                   <select value={recurringDay} onChange={e=>setRecurringDay(parseInt(e.target.value))} className="input-field bg-white">
                     <option value={0}>Sunday</option><option value={1}>Monday</option>
                     <option value={2}>Tuesday</option><option value={3}>Wednesday</option>
                     <option value={4}>Thursday</option><option value={5}>Friday</option>
                     <option value={6}>Saturday</option>
                   </select>
                 </div>
                 <div>
                   <label className="label">Horizon Lock (End)</label>
                   <input type="date" value={recurringEndDate} onChange={e=>setRecurringEndDate(e.target.value)} min={selectedDate} className="input-field bg-white" required={isRecurring} />
                 </div>
               </div>
             )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-black/5"><button type="button" onClick={()=>setShowModal(false)} className="btn-secondary">CANCEL</button><button type="submit" className="btn-primary uppercase tracking-widest">{isRecurring ? 'Commit Batch' : 'Commit Entry'}</button></div>
        </form>
      </Modal>

      <Modal isOpen={showViewModal} onClose={()=>setShowViewModal(false)} title="Intelligence Log" size="sm">
        {viewingEvent && (
          <div className="space-y-6 px-1 py-2">
            <div>
              <p className="text-[10px] font-black text-text-disabled uppercase tracking-widest mb-1.5">Network Target</p>
              <p className="text-xl font-black text-text-primary px-3 py-2 bg-surface-50 rounded-lg">{viewingEvent.extendedProps.client_name}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-text-disabled uppercase tracking-widest mb-1.5">Scheduled Launch</p>
              <p className="text-sm font-bold text-text-secondary px-3">{viewingEvent.startStr}</p>
            </div>
            {viewingEvent.extendedProps.caption && (
               <div>
                 <p className="text-[10px] font-black text-text-disabled uppercase tracking-widest mb-1.5">Attached Concept</p>
                 <p className="text-sm font-medium text-text-secondary whitespace-pre-wrap px-3">{viewingEvent.extendedProps.caption}</p>
               </div>
            )}
            <div className="flex flex-col gap-3 pt-8 border-t border-black/5">
              <button type="button" onClick={handleDeleteEvent} className="w-full bg-red-50 text-red-500 py-3.5 rounded-xl font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all text-xs shadow-sm">Purge Scheduled Event</button>
              <button type="button" onClick={()=>setShowViewModal(false)} className="w-full border border-black/10 text-text-secondary py-3.5 rounded-xl font-black uppercase tracking-widest hover:bg-surface-50 transition-all text-xs">Acknowledge</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
