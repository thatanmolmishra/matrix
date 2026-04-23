import { useState, useEffect, useMemo } from 'react';
import { analytics as api, clients as clientsApi, posts as postsApi } from '../services/api';
import { useSearchParams } from 'react-router-dom';
import { useClient } from '../contexts/ClientContext';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import Modal from '../components/Modal';
import { 
  Plus, TrendingUp, Eye, Users, 
  BarChart3, PieChart, Activity, 
  ArrowUpRight, ArrowDownRight, Target, Share2, 
  MessageSquare, Heart, Trash2, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
);

const chartConfig = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: '#fff', titleColor: '#191919', bodyColor: '#666', borderColor: 'rgba(0,0,0,0.08)', borderWidth: 1, padding: 12, cornerRadius: 12, displayColors: false }
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#8c8c8c', font: { size: 10, weight: '600' } } },
    y: { grid: { color: 'rgba(0,0,0,0.04)', drawBorder: false }, ticks: { color: '#8c8c8c', font: { size: 10, weight: '600' } } }
  }
};

export default function Analytics() {
  const [searchParams] = useSearchParams();
  const [clients, setClients] = useState([]);
  const { selectedClientId } = useClient();
  const [selectedClient, setSelectedClient] = useState(searchParams.get('client') || selectedClientId || '');
  const [perfData, setPerfData] = useState([]);
  const [insights, setInsights] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postAnalyticsMap, setPostAnalyticsMap] = useState({});
  const [showAddPerf, setShowAddPerf] = useState(false);
  const [showAddPostAnalytics, setShowAddPostAnalytics] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState('');
  const [perfForm, setPerfForm] = useState({ date_from:'', date_to:'', impressions:0, members_reached:0, followers:0 });
  const [paForm, setPaForm] = useState({ impressions:0, likes:0, comments:0 });
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => { clientsApi.getAll().then(r=>setClients(r.data)); }, []);
  useEffect(() => { if (selectedClientId && !searchParams.get('client')) setSelectedClient(selectedClientId); }, [selectedClientId]);

  useEffect(() => {
    if (!selectedClient) { setLoading(false); return; }
    setLoading(true);
    const loadData = async () => {
      try {
        const [perf, ins, pst] = await Promise.all([
          api.getPerformance(selectedClient),
          api.getInsights(selectedClient),
          postsApi.getAll({client_id:selectedClient})
        ]);
        setPerfData(perf.data);
        setInsights(ins.data);
        const postedItems = pst.data.filter(p => p.status === 'posted');
        setPosts(postedItems);
        const paResults = await Promise.all(postedItems.map(p => api.getPostAnalytics(p.id)));
        const newMap = {};
        paResults.forEach((res, idx) => { if (res?.data?.length && postedItems[idx]) newMap[postedItems[idx].id] = res.data[0]; });
        setPostAnalyticsMap(newMap);
      } catch (err) { toast.error('Telemetry link unstable'); } finally { setLoading(false); }
    };
    loadData();
  }, [selectedClient]);

  const addPerf = async (e) => {
    e.preventDefault();
    try {
      await api.addPerformance({ ...perfForm, client_id: selectedClient });
      toast.success('Performance audit log updated');
      setShowAddPerf(false);
      const res = await api.getPerformance(selectedClient);
      setPerfData(res.data);
      const ins = await api.getInsights(selectedClient);
      setInsights(ins.data);
    } catch (err) { toast.error('Audit sync failed'); }
  };

  const addPostAnalytics = async (e) => {
    e.preventDefault();
    try {
      await api.addPostAnalytics(selectedPostId, { ...paForm, post_id: selectedPostId });
      toast.success('Network pulse synchronized');
      setShowAddPostAnalytics(false);
      const res = await api.getPostAnalytics(selectedPostId);
      if (res.data.length) setPostAnalyticsMap(prev => ({ ...prev, [selectedPostId]: res.data[0] }));
    } catch (err) { toast.error('Pulse sync failure'); }
  };

  const executeDeletePerf = async () => {
    if (!deleteConfirm) return;
    try {
      await api.deletePerformance(deleteConfirm);
      toast.success('Performance entry purged');
      setDeleteConfirm(null);
      const res = await api.getPerformance(selectedClient);
      setPerfData(res.data);
      const ins = await api.getInsights(selectedClient);
      setInsights(ins.data);
    } catch (err) { toast.error('Purge failed'); }
  };

  const stats = useMemo(() => {
    if (!insights) return [];
    return [
      { label: 'Followers', value: (insights.currentFollowers || 0).toLocaleString(), change: insights.growthPercent, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
      { label: 'Growth', value: insights.followerGrowth >= 0 ? `+${insights.followerGrowth}` : insights.followerGrowth, sub: 'This period', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
      { label: 'Avg Engagement', value: `${insights.avgEngagement}%`, sub: 'Above average', icon: Eye, color: 'text-orange-500', bg: 'bg-orange-50' },
      { label: 'Activity', value: insights.totalPosts, sub: 'Posts tracked', icon: BarChart3, color: 'text-purple-600', bg: 'bg-purple-50' },
    ];
  }, [insights]);

  const impressionsChart = useMemo(() => {
    if (!perfData?.length) return null;
    return {
      labels: perfData.map(p => p.date_to ? format(new Date(p.date_to), 'MMM d') : ''),
      datasets: [{ label: 'Views', data: perfData.map(p => parseInt(p.impressions || 0)), borderColor: '#0A66C2', backgroundColor: 'rgba(10, 102, 194, 0.05)', fill: true, tension: 0.4, pointRadius: 0, pointHoverRadius: 6, pointBackgroundColor: '#fff', pointBorderColor: '#0A66C2', pointBorderWidth: 2 }]
    };
  }, [perfData]);

  const followersChart = useMemo(() => {
    if (!perfData?.length) return null;
    return {
      labels: perfData.map(p => p.date_to ? format(new Date(p.date_to), 'MMM d') : ''),
      datasets: [{ label: 'Growth', data: perfData.map(p => parseInt(p.followers || 0)), backgroundColor: '#0A66C2', borderRadius: 4 }]
    };
  }, [perfData]);

  if (loading) return <div className="flex items-center justify-center h-[500px]"><div className="w-10 h-10 border-4 border-linkedin-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <>
      <div className="space-y-8 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-text-primary flex items-center gap-2"><Activity className="w-5 h-5 sm:w-6 sm:h-6 text-linkedin-600" /> Analytics</h2>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">Deeper intelligence into your network visibility.</p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <select value={selectedClient} onChange={e => setSelectedClient(e.target.value)} className="bg-white border border-black/10 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-text-primary shadow-sm hover:border-black/20 outline-none transition-all w-full sm:w-60">
              <option value="">Switch Workspace...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {selectedClient && (
              <button onClick={() => setShowAddPerf(true)} className="bg-[#0a66c2] text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-linkedin-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 w-full sm:w-auto">
                <Plus className="w-4 h-4" /> Add Data
              </button>
            )}
          </div>
        </div>

        {!selectedClient ? (
          <div className="card p-20 text-center bg-white border-dashed border-2 border-black/5">
            <PieChart className="w-16 h-16 text-text-disabled mx-auto mb-4 opacity-30" />
            <h3 className="text-xl font-bold text-text-primary mb-2">Select a client workspace</h3>
            <p className="text-text-secondary max-w-sm mx-auto">Choose a client from the dropdown above to view their performance metrics.</p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {stats.map((s, i) => (
                <div key={i} className="card p-4 sm:p-6 bg-white border border-black/5 shadow-sm hover:shadow-xl transition-all group">
                  <div className="flex items-start justify-between">
                    <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl ${s.bg} flex items-center justify-center group-hover:rotate-12 transition-transform`}><s.icon className={`w-4 h-4 sm:w-6 sm:h-6 ${s.color}`} /></div>
                    {s.change && <span className={`flex items-center text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full ${parseFloat(s.change) >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{parseFloat(s.change) >= 0 ? <ArrowUpRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" /> : <ArrowDownRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5" />}{s.change}%</span>}
                  </div>
                  <div className="mt-3 sm:mt-4"><h4 className="text-xl sm:text-3xl font-black text-text-primary tracking-tight">{s.value}</h4><p className="text-[10px] sm:text-xs font-black text-text-disabled uppercase mt-0.5 sm:mt-1 tracking-widest leading-tight">{s.label}</p></div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-2 gap-2 sm:gap-8">
              <div className="card p-3 sm:p-8 bg-white border border-black/5 shadow-sm">
                <div className="flex items-center justify-between mb-2 sm:mb-8"><h3 className="font-black text-[11px] sm:text-lg text-text-primary flex items-center gap-1.5 sm:gap-2"><Eye className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-linkedin-600" /> REACH <span className="hidden sm:inline">Metrics</span></h3></div>
                <div className="h-32 sm:h-72">{perfData.length > 0 ? <Line data={impressionsChart} options={chartConfig} /> : <div className="h-full flex flex-col items-center justify-center text-text-disabled bg-surface-50 rounded-xl sm:rounded-3xl border border-dashed border-black/5"><Activity className="w-6 h-6 sm:w-10 sm:h-10 mb-2 opacity-20" /><p className="text-[10px] sm:text-sm font-bold">Need Data</p></div>}</div>
              </div>
              <div className="card p-3 sm:p-8 bg-white border border-black/5 shadow-sm">
                <div className="flex items-center justify-between mb-2 sm:mb-8"><h3 className="font-black text-[11px] sm:text-lg text-text-primary flex items-center gap-1.5 sm:gap-2"><Users className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-indigo-600" /> EXP <span className="hidden sm:inline">Logs</span></h3></div>
                <div className="h-32 sm:h-72">{perfData.length > 0 ? <Bar data={followersChart} options={chartConfig} /> : <div className="h-full flex flex-col items-center justify-center text-text-disabled bg-surface-50 rounded-xl sm:rounded-3xl border border-dashed border-black/5"><TrendingUp className="w-6 h-6 sm:w-10 sm:h-10 mb-2 opacity-20" /><p className="text-[10px] sm:text-sm font-bold">Wait</p></div>}</div>
              </div>
            </div>

            <div className="card p-0 bg-white border border-black/5 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-black/5 flex flex-col sm:flex-row sm:items-center justify-between bg-surface-50/50 gap-3"><h3 className="font-black text-base sm:text-lg text-text-primary uppercase tracking-tight">Recent Broadcast Output</h3><div className="text-[9px] sm:text-[10px] font-black bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-full uppercase tracking-widest border border-emerald-100 shadow-sm flex items-center gap-1.5 self-start sm:self-auto"><Target className="w-3.5 h-3.5" /> DIALOGUE Tracking Localized</div></div>
              {posts.length === 0 ? <div className="py-20 text-center"><Share2 className="w-16 h-16 text-text-disabled mx-auto mb-4 opacity-20" /><p className="text-text-secondary font-bold">No live items in archive.</p></div> : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-surface-50 border-b border-black/5">
                      <tr>
                        <th className="text-left py-5 px-8 text-[10px] font-black uppercase text-text-disabled tracking-widest">Broadcast Caption</th>
                        <th className="text-center py-5 px-4 text-[10px] font-black uppercase text-text-disabled tracking-widest">Reach</th>
                        <th className="text-center py-5 px-4 text-[10px] font-black uppercase text-text-disabled tracking-widest">Dialogue</th>
                        <th className="text-center py-5 px-4 text-[10px] font-black uppercase text-text-disabled tracking-widest">Engagement</th>
                        <th className="text-right py-5 px-8 text-[10px] font-black uppercase text-text-disabled tracking-widest">Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04]">
                      {posts.map(p => {
                        const pa = postAnalyticsMap[p.id];
                        return (
                          <tr key={p.id} className="group hover:bg-surface-50/30 transition-colors">
                            <td className="py-6 px-8"><p className="text-sm font-black text-text-primary line-clamp-1 max-w-xs">{p.caption || 'Live Broadast'}</p><p className="text-[10px] font-bold text-text-disabled mt-1 uppercase tracking-tighter">Event Time: {p.posted_at ? format(new Date(p.posted_at), 'MMM d, yyyy') : '-'}</p></td>
                            <td className="py-6 px-4 text-center"><span className="text-sm font-black text-text-primary">{pa?.impressions?.toLocaleString() || '-'}</span></td>
                            <td className="py-6 px-4"><div className="flex items-center justify-center gap-3 text-xs font-black text-text-secondary"><span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> {pa?.likes || 0}</span><span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5 text-linkedin-600" /> {pa?.comments || 0}</span></div></td>
                            <td className="py-6 px-4 text-center"><span className={`text-sm font-black py-1 px-3 rounded-full ${pa?.engagement_rate >= 5 ? 'bg-emerald-50 text-emerald-600' : 'bg-linkedin-50 text-linkedin-600'}`}>{pa?.engagement_rate ? `${pa.engagement_rate}%` : '-'}</span></td>
                            <td className="py-6 px-8 text-right"><button onClick={() => { setSelectedPostId(p.id); setPaForm({impressions:pa?.impressions||0,likes:pa?.likes||0,comments:pa?.comments||0}); setShowAddPostAnalytics(true); }} className={`text-[10px] font-black uppercase py-2 px-4 rounded-xl transition-all ${pa ? 'bg-surface-100 text-text-primary hover:bg-surface-200' : 'bg-linkedin-600 text-white shadow-lg hover:bg-linkedin-700'}`}>{pa ? 'Update Pulse' : 'Sync Pulse'}</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card p-5 sm:p-8 bg-[#191919] text-white overflow-hidden shadow-2xl relative rounded-[24px] sm:rounded-[40px]">
              <div className="absolute top-0 right-0 p-8 opacity-5"><Activity className="w-32 h-32 sm:w-64 sm:h-64" /></div>
              <div className="relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-10 gap-4">
                  <div><h3 className="text-xl sm:text-2xl font-black tracking-tight">Performance Audit Logs</h3><p className="text-white/40 text-xs sm:text-sm mt-1">Chronological record of growth telemetry.</p></div>
                  <button onClick={() => setShowAddPerf(true)} className="bg-white text-black px-6 py-2.5 rounded-xl text-xs font-black shadow-xl hover:bg-white/90 transition-all uppercase tracking-widest self-start sm:self-auto">New Entry</button>
                </div>
                {!perfData?.length ? <div className="py-20 text-center text-white/20 font-black italic tracking-widest uppercase">Telemetry buffer empty</div> : (
                  <div className="grid gap-4">
                    {perfData.slice().reverse().map(log => (
                      <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 bg-white/5 border border-white/5 rounded-[20px] sm:rounded-[32px] hover:bg-white/10 transition-all group gap-4 sm:gap-0">
                        <div className="flex items-center gap-4 sm:gap-6"><div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 font-black text-xs sm:text-sm text-white/60 shrink-0">{format(new Date(log.date_to), 'dd')}</div><div className="min-w-0"><p className="text-sm sm:text-base font-black text-white/90 truncate">{format(new Date(log.date_from), 'MMM d')} - {format(new Date(log.date_to), 'MMM d, yyyy')}</p><div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-1.5"><span className="text-[9px] sm:text-[10px] font-black text-blue-400 uppercase tracking-widest">{log.impressions.toLocaleString()} REACH</span><span className="text-[9px] sm:text-[10px] font-black text-emerald-400 uppercase tracking-widest">{log.followers.toLocaleString()} EXP</span></div></div></div>
                        <button onClick={() => setDeleteConfirm(log.id)} className="p-2 sm:p-3 sm:opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/20 rounded-xl sm:rounded-2xl text-red-400 border border-white/10 sm:border-0 self-end sm:self-auto"><Trash2 className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals outside main flow */}
      <Modal isOpen={showAddPerf} onClose={() => setShowAddPerf(false)} title="New Audit Entry" size="md">
        <form onSubmit={addPerf} className="space-y-4 pt-2 pb-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Window Start</label><input type="date" value={perfForm.date_from} onChange={e=>setPerfForm({...perfForm,date_from:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" required/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">Window End</label><input type="date" value={perfForm.date_to} onChange={e=>setPerfForm({...perfForm,date_to:e.target.value})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary" required/></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">REACH</label><input type="number" value={perfForm.impressions} onChange={e=>setPerfForm({...perfForm,impressions:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">AUDIENCE</label><input type="number" value={perfForm.members_reached} onChange={e=>setPerfForm({...perfForm,members_reached:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">EXPANSION</label><input type="number" value={perfForm.followers} onChange={e=>setPerfForm({...perfForm,followers:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5"><button type="button" onClick={() => setShowAddPerf(false)} className="px-6 py-2 text-[10px] font-black text-text-secondary">CANCEL</button><button type="submit" className="bg-[#191919] text-white px-8 py-2 rounded-xl text-[10px] font-black shadow-lg uppercase tracking-widest">Commit Audit</button></div>
        </form>
      </Modal>

      <Modal isOpen={showAddPostAnalytics} onClose={() => setShowAddPostAnalytics(false)} title="Network Pulse Protocol" size="md">
        <form onSubmit={addPostAnalytics} className="space-y-4 pt-2 pb-1">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">REACH</label><input type="number" value={paForm.impressions} onChange={e=>setPaForm({...paForm,impressions:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">APPRECIATION</label><input type="number" value={paForm.likes} onChange={e=>setPaForm({...paForm,likes:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
            <div className="space-y-1 px-1"><label className="text-[9px] font-black text-text-disabled uppercase tracking-widest pl-1">DIALOGUE</label><input type="number" value={paForm.comments} onChange={e=>setPaForm({...paForm,comments:parseInt(e.target.value)||0})} className="w-full bg-surface-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-text-primary"/></div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-black/5"><button type="button" onClick={() => setShowAddPostAnalytics(false)} className="px-6 py-2 text-[10px] font-black text-text-secondary">CANCEL</button><button type="submit" className="bg-[#0a66c2] text-white px-8 py-2 rounded-xl text-[10px] font-black shadow-lg uppercase tracking-widest">Sync Metrics</button></div>
        </form>
      </Modal>

      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Purge Record" size="sm">
        <div className="p-2">
          <div className="w-16 h-16 rounded-3xl bg-red-50 flex items-center justify-center mx-auto mb-6"><AlertCircle className="w-8 h-8 text-red-500" /></div>
          <h3 className="text-xl font-black text-text-primary text-center">Wipe telemetry block?</h3>
          <p className="text-sm text-text-secondary text-center mt-2 font-medium">This will remove the historical data point from trends. Irreversible.</p>
          <div className="flex flex-col gap-3 mt-8"><button onClick={executeDeletePerf} className="w-full bg-red-500 text-white py-4 rounded-2xl font-black shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all uppercase tracking-widest text-xs">Purge Analytics</button><button onClick={() => setDeleteConfirm(null)} className="w-full py-4 text-xs font-black text-text-secondary hover:text-text-primary transition-colors uppercase tracking-widest">Keep Data</button></div>
        </div>
      </Modal>
    </>
  );
}
