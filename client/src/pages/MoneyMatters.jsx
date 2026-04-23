import { useState, useEffect, useMemo } from 'react';
import { useClient } from '../contexts/ClientContext';
import { payments as api, clients as clientsApi } from '../services/api';
import { 
  Wallet, TrendingUp, HandCoins, Building2, Plus, 
  CheckCircle2, Circle, Pencil, Trash2, CalendarDays,
  ArrowUpRight, ArrowDownRight, CreditCard, Banknote,
  AlertCircle, ChevronRight, Activity, Receipt, Clock, User
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { format } from 'date-fns';

export default function MoneyMatters() {
  const { selectedClientId, selectedClient, clientList } = useClient();
  const [payments, setPayments] = useState([]);
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const [form, setForm] = useState({ client_id: '', title: '', month_year: '', due_date: '', amount_expected: 0, amount_received: 0, is_paid: false, notes: '' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = selectedClientId ? { client_id: selectedClientId } : {};
      const [pRes, cRes] = await Promise.all([
        api.getAll(params),
        clientsApi.getAll()
      ]);
      setPayments(pRes.data);
      setClients(cRes.data);
    } catch (err) {
      toast.error('Financial ledger sync failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedClientId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.client_id) { toast.error('Target client required'); return; }
    try {
      if (editing) { await api.update(editing, form); toast.success('Ledger updated'); }
      else { await api.create(form); toast.success('Record created'); }
      setShowModal(false); setEditing(null); loadData();
    } catch (err) { toast.error('Ledger write failed'); }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ client_id: selectedClientId || '', title: '', month_year: '', due_date: '', amount_expected: 0, amount_received: 0, is_paid: false, notes: '' });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditing(p.id);
    setForm({
      client_id: p.client_id, title: p.title || '', month_year: p.month_year || '',
      due_date: p.due_date ? p.due_date.split('T')[0] : '',
      amount_expected: parseFloat(p.amount_expected) || 0,
      amount_received: parseFloat(p.amount_received) || 0,
      is_paid: p.is_paid || false, notes: p.notes || ''
    });
    setShowModal(true);
  };

  const togglePaid = async (p) => {
    try {
      const newPaid = !p.is_paid;
      await api.update(p.id, { 
        ...p, due_date: p.due_date ? p.due_date.split('T')[0] : null, 
        is_paid: newPaid, amount_received: newPaid ? p.amount_expected : p.amount_received
      });
      toast.success(newPaid ? 'Payment Liquidated' : 'Dues Restored');
      loadData();
    } catch (err) { toast.error('Update failed'); }
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(deleteConfirm);
      toast.success('Record purged');
      setDeleteConfirm(null);
      loadData();
    } catch (err) { toast.error('Purge failed'); }
  };

  const groupedPayments = useMemo(() => {
    const groups = {};
    payments.forEach(p => {
      if (!groups[p.month_year]) groups[p.month_year] = [];
      groups[p.month_year].push(p);
    });
    return groups;
  }, [payments]);

  const totalExpected = payments.reduce((acc, p) => acc + parseFloat(p.amount_expected || 0), 0);
  const totalReceived = payments.reduce((acc, p) => acc + parseFloat(p.amount_received || 0), 0);
  const totalBalance = totalExpected - totalReceived;

  return (
    <div className="space-y-5 animate-fadeIn pb-8">
      <div className="relative overflow-hidden rounded-2xl bg-[#191919] text-white p-6 shadow-lg">
        <div className="absolute top-0 right-0 p-6 opacity-10"><Banknote className="w-40 h-40" /></div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col items-start gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-400" /> Money Matters</h2>
            <p className="text-white/50 text-xs sm:text-sm font-medium w-full">{selectedClientId ? `Tracking payments for ${selectedClient?.name}.` : 'Overview of all client payments and balances.'}</p>
            <button onClick={openAdd} className="bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-semibold hover:bg-emerald-600 transition-all flex items-center gap-1.5 mt-2 w-full sm:w-auto justify-center"><Plus className="w-4 h-4" /> Add Payment</button>
          </div>
          <div className="grid grid-cols-2 gap-3 flex-1 max-w-sm">
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10"><p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-400 mb-0.5">Total Collected</p><h3 className="text-xl font-bold">₹{totalReceived.toLocaleString()}</h3></div>
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10"><p className="text-[9px] font-semibold uppercase tracking-wider text-orange-400 mb-0.5">Total Pending</p><h3 className="text-xl font-bold">₹{totalBalance.toLocaleString()}</h3></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: 'Revenue Received', value: totalReceived.toLocaleString(), icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Outstanding', value: totalBalance.toLocaleString(), icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Total Expected', value: totalExpected.toLocaleString(), icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((card, i) => (
          <div key={i} className="card p-4 bg-white border border-black/5 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-2"><div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}><card.icon className={`w-4 h-4 ${card.color}`} /></div></div>
            <h4 className="text-xl font-bold text-text-primary">₹{card.value}</h4>
            <p className="text-xs font-medium text-text-secondary mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {loading ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-3 border-linkedin-500 border-t-transparent rounded-full animate-spin" /></div> : payments.length === 0 ? <div className="card p-12 text-center border-dashed border-2 bg-white/50"><Banknote className="w-10 h-10 mx-auto mb-3 text-text-disabled opacity-30" /><p className="text-sm font-medium text-text-secondary">No payments yet.</p></div> : (
        <div className="space-y-12">
          {Object.entries(groupedPayments).map(([month, monthPayments]) => (
            <div key={month} className="space-y-6">
              <div className="flex items-center gap-3"><div className="p-3 rounded-2xl bg-white shadow-sm border border-black/5"><CalendarDays className="w-5 h-5 text-indigo-600" /></div><div><h3 className="text-xl font-black text-text-primary tracking-tight">{month.match(/^\d{4}-\d{2}$/) ? format(new Date(month + '-01T00:00:00'), 'MMMM yyyy') : month}</h3><p className="text-xs font-bold text-text-disabled uppercase mt-0.5">Billing Logic</p></div></div>
              <div className="grid gap-4">
                {monthPayments.map(p => {
                  const client = clients.find(c => c.id === p.client_id);
                  return (
                    <div key={p.id} className={`group flex flex-col md:flex-row items-start sm:items-center justify-between p-4 sm:p-6 rounded-2xl sm:rounded-[32px] border ${p.is_paid ? 'bg-emerald-50/20 border-emerald-100' : 'bg-white border-black/5 shadow-sm hover:shadow-xl transition-all duration-500'}`}>
                      <div className="flex items-center gap-3 sm:gap-6 w-full md:w-auto">
                        <button onClick={() => togglePaid(p)} className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl shrink-0 flex items-center justify-center transition-all ${p.is_paid ? 'bg-emerald-500 text-white' : 'bg-surface-50 text-text-disabled hover:bg-emerald-50 hover:text-emerald-500'}`}>{p.is_paid ? <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" /> : <Circle className="w-5 h-5 sm:w-6 sm:h-6" />}</button>
                        <div className="flex items-center gap-4">
                          {!selectedClientId && (
                            <div className="w-12 h-12 rounded-2xl bg-surface-100 flex items-center justify-center font-black text-white border border-black/5 overflow-hidden shadow-sm" style={{ backgroundColor: client?.color || '#0a66c2' }}>
                              {client?.profile_picture_url ? <img src={`http://localhost:3001${client.profile_picture_url}`} className="w-full h-full object-cover" /> : p.client_name?.[0]}
                            </div>
                          )}
                          <div>
                            <h4 className="text-base font-black text-text-primary leading-tight">{p.title || (selectedClientId ? (p.month_year.match(/^\d{4}-\d{2}$/) ? format(new Date(p.month_year + '-01T00:00:00'), 'MMMM yyyy') : p.month_year) : p.client_name)}</h4>
                            <div className="flex items-center gap-2 mt-0.5">{!selectedClientId && <span className="text-[10px] text-text-disabled font-bold uppercase tracking-widest">{p.client_name}</span>}<p className="text-xs font-bold text-text-disabled flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Due: {p.due_date ? format(new Date(p.due_date), 'MMM d') : 'Draft'}</p></div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-12 mt-6 md:mt-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-black/5 pt-4 md:pt-0">
                        <div className="flex gap-8"><div className="text-right"><span className="text-[9px] font-black text-text-disabled uppercase block mb-1">Expected</span><span className="text-sm font-black text-text-primary">₹{parseFloat(p.amount_expected).toLocaleString()}</span></div><div className="text-right"><span className="text-[9px] font-black text-emerald-500 uppercase block mb-1">Collected</span><span className={`text-sm font-black ${p.is_paid ? 'text-emerald-600' : 'text-text-primary'}`}>₹{parseFloat(p.amount_received).toLocaleString()}</span></div></div>
                        <div className="flex items-center gap-2"><button onClick={() => openEdit(p)} className="p-2 rounded-xl text-text-disabled hover:text-linkedin-600 hover:bg-linkedin-50 transition-all"><Pencil className="w-4 h-4" /></button><button onClick={() => setDeleteConfirm(p.id)} className="p-2 rounded-xl text-text-disabled hover:text-red-500 hover:bg-red-50 transition-all"><Trash2 className="w-4 h-4" /></button></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? `Update Payment` : 'New Payment'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 pb-1">
          <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Payment Reference</label><input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" placeholder="e.g. June Retainer" /></div>
          {!selectedClientId && (
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Target Client Logic</label><select value={form.client_id} onChange={e => setForm({...form, client_id: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" required><option value="">Select a workspace...</option>{clientList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Billing Month</label><input type="month" value={form.month_year?.match(/^\d{4}-\d{2}$/) ? form.month_year : ''} onChange={e => setForm({...form, month_year: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" required /></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Extraction Deadline</label><input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Expected (₹)</label><input type="number" value={form.amount_expected} onChange={e => setForm({...form, amount_expected: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-black text-text-primary" required /></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Received (₹)</label><input type="number" value={form.amount_received} onChange={e => setForm({...form, amount_received: e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-black text-text-primary" required /></div>
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer group px-3 py-3 rounded-2xl bg-surface-50 hover:bg-emerald-50 transition-colors"><div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${form.is_paid ? 'bg-emerald-500 text-white' : 'bg-white border border-black/10'}`}>{form.is_paid ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4 text-text-disabled" />}</div><input type="checkbox" checked={form.is_paid} onChange={e => setForm({...form, is_paid: e.target.checked})} className="hidden" /><span className="text-xs font-bold text-text-secondary group-hover:text-emerald-700 transition-colors">Mark as paid</span></label>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5"><button type="button" onClick={() => setShowModal(false)} className="px-6 py-2 text-[10px] font-black text-text-secondary">CANCEL</button><button type="submit" className="bg-[#191919] text-white px-8 py-2 rounded-xl text-[10px] font-black shadow-lg uppercase tracking-widest">Commit Entry</button></div>
        </form>
      </Modal>

      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Purge Record" size="sm">
        <div className="p-2"><div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center mx-auto mb-6"><AlertCircle className="w-8 h-8 text-red-500" /></div><h3 className="text-xl font-black text-text-primary text-center">Wipe financial block?</h3><p className="text-sm text-text-secondary text-center mt-2 font-medium">This cannot be undone. Purging history.</p><div className="flex flex-col gap-3 mt-8"><button onClick={executeDelete} className="w-full bg-red-500 text-white py-4 rounded-2xl font-black shadow-xl uppercase tracking-widest text-xs">Purge History</button><button onClick={() => setDeleteConfirm(null)} className="w-full py-4 text-xs font-black text-text-secondary uppercase tracking-widest">Abort</button></div></div>
      </Modal>
    </div>
  );
}
