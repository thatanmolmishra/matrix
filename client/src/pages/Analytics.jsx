import { useState, useEffect } from 'react';
import { analytics as api, clients as clientsApi, posts as postsApi } from '../services/api';
import { useSearchParams } from 'react-router-dom';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import Modal from '../components/Modal';
import { Plus, TrendingUp, Eye, Users, Award, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);
const chartOpts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false},tooltip:{backgroundColor:'#12121a',borderColor:'rgba(255,255,255,0.06)',borderWidth:1,titleColor:'#e4e4e7',bodyColor:'#a1a1aa',padding:12,cornerRadius:8}}, scales:{x:{grid:{color:'rgba(255,255,255,0.03)'},ticks:{color:'#71717a',font:{size:11}}},y:{grid:{color:'rgba(255,255,255,0.03)'},ticks:{color:'#71717a',font:{size:11}}}} };

export default function Analytics() {
  const [searchParams] = useSearchParams();
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(searchParams.get('client')||'');
  const [perfData, setPerfData] = useState([]);
  const [insights, setInsights] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postAnalyticsMap, setPostAnalyticsMap] = useState({});
  const [showAddPerf, setShowAddPerf] = useState(false);
  const [showAddPostAnalytics, setShowAddPostAnalytics] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState('');
  const [perfForm, setPerfForm] = useState({ date_from:'', date_to:'', impressions:0, members_reached:0, followers:0 });
  const [paForm, setPaForm] = useState({ impressions:0, likes:0, comments:0 });

  useEffect(() => { clientsApi.getAll().then(r=>setClients(r.data)); }, []);
  useEffect(() => {
    if (!selectedClient) return;
    api.getPerformance(selectedClient).then(r=>setPerfData(r.data));
    api.getInsights(selectedClient).then(r=>setInsights(r.data));
    postsApi.getAll({client_id:selectedClient}).then(r=>{
      setPosts(r.data.filter(p=>p.status==='posted'));
      r.data.filter(p=>p.status==='posted').forEach(p=>{
        api.getPostAnalytics(p.id).then(res=>{
          if(res.data.length) setPostAnalyticsMap(prev=>({...prev,[p.id]:res.data[0]}));
        });
      });
    });
  }, [selectedClient]);

  const addPerf = async (e) => {
    e.preventDefault();
    await api.addPerformance({ client_id:selectedClient, ...perfForm });
    toast.success('Performance data added');
    setShowAddPerf(false);
    api.getPerformance(selectedClient).then(r=>setPerfData(r.data));
    api.getInsights(selectedClient).then(r=>setInsights(r.data));
  };

  const addPostAnalytics = async (e) => {
    e.preventDefault();
    await api.addPostAnalytics(selectedPostId, paForm);
    toast.success('Post analytics added');
    setShowAddPostAnalytics(false);
    const res = await api.getPostAnalytics(selectedPostId);
    if(res.data.length) setPostAnalyticsMap(prev=>({...prev,[selectedPostId]:res.data[0]}));
    api.getInsights(selectedClient).then(r=>setInsights(r.data));
  };

  const impressionsChart = { labels: perfData.map(p=>format(new Date(p.date_to),'MMM d')),
    datasets: [{ label:'Impressions', data:perfData.map(p=>p.impressions), borderColor:'#00ff41', backgroundColor:'rgba(0,255,65,0.1)', fill:true, tension:0.4, pointRadius:4, pointBackgroundColor:'#00ff41' }] };
  const followersChart = { labels: perfData.map(p=>format(new Date(p.date_to),'MMM d')),
    datasets: [{ label:'Followers', data:perfData.map(p=>p.followers), backgroundColor:'rgba(0,255,65,0.2)', borderColor:'#00ff41', borderWidth:1, borderRadius:6 }] };

  const funnelData = insights ? {
    labels:['Impressions','Reach','Engagement'],
    datasets:[{data:[perfData.reduce((s,p)=>s+p.impressions,0), perfData.reduce((s,p)=>s+p.members_reached,0), Math.round(parseFloat(insights.avgEngagement||0)*perfData.reduce((s,p)=>s+p.impressions,0)/100)],
      backgroundColor:['rgba(0,255,65,0.3)','rgba(0,212,170,0.3)','rgba(59,130,246,0.3)'],borderColor:['#00ff41','#00d4aa','#3b82f6'],borderWidth:2}]
  } : null;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Performance Analytics</h2>
        <div className="flex items-center gap-3">
          <select value={selectedClient} onChange={e=>setSelectedClient(e.target.value)} className="input-field w-56"><option value="">Select a client</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
          {selectedClient && <button onClick={()=>{setPerfForm({date_from:'',date_to:'',impressions:0,members_reached:0,followers:0});setShowAddPerf(true)}} className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Add Data</button>}
        </div>
      </div>

      {!selectedClient ? <div className="glass-card p-16 text-center"><TrendingUp className="w-16 h-16 text-dark-300 mx-auto mb-4"/><p className="text-dark-200 text-lg">Select a client to view analytics</p></div> : (
        <>
          {insights && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {l:'Current Followers',v:(insights.currentFollowers||0).toLocaleString(),icon:Users,color:'text-blue-400',bg:'bg-blue-500/10'},
                {l:'Follower Growth',v:`${insights.followerGrowth>=0?'+':''}${insights.followerGrowth} (${insights.growthPercent}%)`,icon:TrendingUp,color:'text-emerald-400',bg:'bg-emerald-500/10'},
                {l:'Avg Engagement',v:`${insights.avgEngagement}%`,icon:Eye,color:'text-matrix-500',bg:'bg-matrix-500/10'},
                {l:'Total Posts',v:insights.totalPosts,icon:Award,color:'text-purple-400',bg:'bg-purple-500/10'},
              ].map((s,i)=>(
                <div key={i} className="glass-card-hover p-4"><div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}><s.icon className={`w-4 h-4 ${s.color}`}/></div><p className="text-lg font-bold">{s.v}</p><p className="text-xs text-dark-200">{s.l}</p></div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5"><h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4">Impressions Over Time</h3><div className="h-64">{perfData.length>0?<Line data={impressionsChart} options={chartOpts}/>:<p className="text-dark-300 text-sm text-center py-20">No data yet. Add performance data.</p>}</div></div>
            <div className="glass-card p-5"><h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4">Follower Growth</h3><div className="h-64">{perfData.length>0?<Bar data={followersChart} options={chartOpts}/>:<p className="text-dark-300 text-sm text-center py-20">No data yet.</p>}</div></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {funnelData && perfData.length>0 && <div className="glass-card p-5"><h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4">Growth Funnel</h3><div className="h-56 flex items-center justify-center"><Doughnut data={funnelData} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#a1a1aa'}},tooltip:{backgroundColor:'#12121a',titleColor:'#e4e4e7',bodyColor:'#a1a1aa'}},cutout:'60%'}}/></div></div>}
            {insights?.bestPost && <div className="glass-card p-5"><h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4 flex items-center gap-2"><Award className="w-4 h-4 text-emerald-400"/>Best Post</h3><p className="text-sm mb-2 leading-relaxed">{insights.bestPost.caption?.substring(0,150)}</p><p className="text-xs text-matrix-500 font-medium">Engagement: {insights.bestPost.engagement_rate}%</p></div>}
            {insights?.tagInsights?.length > 0 && <div className="glass-card p-5"><h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4 flex items-center gap-2"><Tag className="w-4 h-4 text-purple-400"/>Tag Performance</h3><div className="space-y-2">{insights.tagInsights.map(t=>(<div key={t.name} className="flex items-center justify-between p-2 rounded-lg bg-dark-900/50"><div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:t.color}}/><span className="text-sm">{t.name}</span></div><span className="text-sm font-medium text-matrix-500">{t.avgEngagement}%</span></div>))}</div></div>}
          </div>

          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4">Post-Level Analytics</h3>
            {posts.length === 0 ? <p className="text-dark-300 text-sm text-center py-8">No posted content yet</p> : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr className="border-b border-white/[0.06]"><th className="text-left py-2 px-2 text-dark-200 font-medium">Post</th><th className="text-right py-2 px-2 text-dark-200 font-medium">Impressions</th><th className="text-right py-2 px-2 text-dark-200 font-medium">Likes</th><th className="text-right py-2 px-2 text-dark-200 font-medium">Comments</th><th className="text-right py-2 px-2 text-dark-200 font-medium">Engagement</th><th className="py-2 px-2"></th></tr></thead>
                <tbody>{posts.map(p=>{
                  const pa = postAnalyticsMap[p.id];
                  return (
                    <tr key={p.id} className="border-b border-white/[0.04] hover:bg-dark-700/30">
                      <td className="py-2.5 px-2 max-w-[250px] truncate">{p.caption?.substring(0,60)||'Untitled'}</td>
                      <td className="text-right py-2.5 px-2">{pa?.impressions?.toLocaleString()||'-'}</td>
                      <td className="text-right py-2.5 px-2">{pa?.likes?.toLocaleString()||'-'}</td>
                      <td className="text-right py-2.5 px-2">{pa?.comments?.toLocaleString()||'-'}</td>
                      <td className="text-right py-2.5 px-2 text-matrix-500 font-medium">{pa?.engagement_rate?`${pa.engagement_rate}%`:'-'}</td>
                      <td className="text-right py-2.5 px-2">{!pa&&<button onClick={()=>{setSelectedPostId(p.id);setPaForm({impressions:0,likes:0,comments:0});setShowAddPostAnalytics(true)}} className="text-xs text-matrix-500 hover:underline">+ Add</button>}</td>
                    </tr>
                  );
                })}</tbody>
              </table></div>
            )}
          </div>
        </>
      )}

      <Modal isOpen={showAddPerf} onClose={()=>setShowAddPerf(false)} title="Add Performance Data">
        <form onSubmit={addPerf} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">From Date *</label><input type="date" value={perfForm.date_from} onChange={e=>setPerfForm({...perfForm,date_from:e.target.value})} className="input-field" required/></div>
            <div><label className="label">To Date *</label><input type="date" value={perfForm.date_to} onChange={e=>setPerfForm({...perfForm,date_to:e.target.value})} className="input-field" required/></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">Impressions</label><input type="number" value={perfForm.impressions} onChange={e=>setPerfForm({...perfForm,impressions:parseInt(e.target.value)||0})} className="input-field"/></div>
            <div><label className="label">Reached</label><input type="number" value={perfForm.members_reached} onChange={e=>setPerfForm({...perfForm,members_reached:parseInt(e.target.value)||0})} className="input-field"/></div>
            <div><label className="label">Followers</label><input type="number" value={perfForm.followers} onChange={e=>setPerfForm({...perfForm,followers:parseInt(e.target.value)||0})} className="input-field"/></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowAddPerf(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Add Data</button></div>
        </form>
      </Modal>

      <Modal isOpen={showAddPostAnalytics} onClose={()=>setShowAddPostAnalytics(false)} title="Add Post Analytics">
        <form onSubmit={addPostAnalytics} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">Impressions</label><input type="number" value={paForm.impressions} onChange={e=>setPaForm({...paForm,impressions:parseInt(e.target.value)||0})} className="input-field"/></div>
            <div><label className="label">Likes</label><input type="number" value={paForm.likes} onChange={e=>setPaForm({...paForm,likes:parseInt(e.target.value)||0})} className="input-field"/></div>
            <div><label className="label">Comments</label><input type="number" value={paForm.comments} onChange={e=>setPaForm({...paForm,comments:parseInt(e.target.value)||0})} className="input-field"/></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={()=>setShowAddPostAnalytics(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Add Analytics</button></div>
        </form>
      </Modal>
    </div>
  );
}
