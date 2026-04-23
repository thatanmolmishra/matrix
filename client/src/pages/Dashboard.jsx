import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { analytics, clients as clientsApi } from '../services/api';
import { useClient } from '../contexts/ClientContext';
import { Users, FileText, TrendingUp, ListTodo, Bell, Calendar, ArrowUpRight, Wallet, CheckCircle2, ChevronRight, Activity, Briefcase, User } from 'lucide-react';
import { format } from 'date-fns';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const { selectedClientId, selectedClient } = useClient();

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    
    Promise.all([
      analytics.getDashboardStats(selectedClientId),
      clientsApi.getAll()
    ]).then(([sRes, cRes]) => {
      if (isMounted) {
        setStats(sRes.data);
        setClients(cRes.data);
        setLoading(false);
      }
    }).catch(() => {
      if (isMounted) setLoading(false);
    });

    return () => { isMounted = false; };
  }, [selectedClientId]);

  const chartData = useMemo(() => {
    if (!stats?.impressionHistory || stats.impressionHistory.length === 0) return null;
    return {
      labels: stats.impressionHistory.map(h => h.date_to ? format(new Date(h.date_to), 'MMM d') : ''),
      datasets: [{
        fill: true,
        label: 'Impressions',
        data: stats.impressionHistory.map(h => parseInt(h.impressions || 0)),
        borderColor: '#fff',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointBackgroundColor: '#fff',
        pointBorderColor: '#0A66C2',
        pointBorderWidth: 2,
      }],
    };
  }, [stats]);

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#fff', titleColor: '#191919', bodyColor: '#191919', displayColors: false, padding: 8, titleFont: { size: 11 }, bodyFont: { size: 11 } } },
    scales: { x: { display: false }, y: { display: false } },
  };

  if (loading) return <div className="flex items-center justify-center h-full min-h-[300px]"><div className="w-8 h-8 border-3 border-linkedin-500 border-t-transparent rounded-full animate-spin" /></div>;

  const balance = stats?.paymentStats ? (stats.paymentStats.expected - stats.paymentStats.received) : 0;

  return (
    <div className="space-y-5 animate-fadeIn pb-8">
      {/* Hero Banner — compact */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-linkedin-600 to-indigo-700 text-white p-6 lg:p-8 shadow-lg">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight">Welcome Back, <span className="text-blue-200">Khushi</span> ✨</h2>
            <p className="text-blue-100/70 mt-1.5 text-sm font-medium">{selectedClientId ? `Managing posts for ${selectedClient?.name}.` : `You're managing ${clients.length} clients.`}</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <div className="bg-white/10 backdrop-blur-md rounded-xl px-4 py-2.5 border border-white/15">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-100/50">Expected</p>
                <p className="text-lg font-bold mt-0.5">₹{(stats?.paymentStats?.expected || 0).toLocaleString()}</p>
              </div>
              <div className="bg-emerald-500/20 backdrop-blur-md rounded-xl px-4 py-2.5 border border-emerald-400/25">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100/50">Collected</p>
                <p className="text-lg font-bold mt-0.5">₹{(stats?.paymentStats?.received || 0).toLocaleString()}</p>
              </div>
              <div className="bg-orange-500/20 backdrop-blur-md rounded-xl px-4 py-2.5 border border-orange-400/25">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-100/50">Balance</p>
                <p className="text-lg font-bold mt-0.5">₹{balance.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="flex-1 w-full max-w-xs h-24 lg:h-32 bg-white/5 backdrop-blur-sm rounded-2xl p-2 border border-white/10">{chartData && <Line data={chartData} options={chartOptions} />}</div>
        </div>
      </div>

      {/* Stat Cards — compact */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Network', value: (stats?.totalFollowers || 0).toLocaleString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', sub: 'Total followers' },
          { label: 'Posts', value: stats?.postsThisMonth || 0, icon: FileText, color: 'text-emerald-600', bg: 'bg-emerald-50', sub: 'This month' },
          { label: 'Total Views', value: (stats?.impressionHistory?.reduce((a,c)=>a+c.impressions,0)||0).toLocaleString(), icon: Activity, color: 'text-indigo-600', bg: 'bg-indigo-50', sub: 'Last 30 days' },
          { label: 'Tasks', value: stats?.pendingTasks || 0, icon: ListTodo, color: 'text-purple-600', bg: 'bg-purple-50', sub: 'Pending' },
        ].map((card, i) => (
          <div key={i} className="group card-hover p-4 bg-white border border-black/[0.05]">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl ${card.bg} flex items-center justify-center group-hover:scale-110 transition-transform`}><card.icon className={`w-4 h-4 ${card.color}`} /></div>
              <span className="text-[9px] font-semibold text-text-disabled uppercase tracking-wider">Live</span>
            </div>
            <h4 className="text-2xl font-bold text-text-primary tracking-tight">{card.value}</h4>
            <p className="text-xs font-medium text-text-secondary mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card p-4 bg-white border border-black/[0.05]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-1.5"><Calendar className="w-4 h-4 text-linkedin-600" /> Upcoming Posts</h3>
            <Link to="/posts" className="text-[11px] font-semibold text-linkedin-600 hover:underline">View All</Link>
          </div>
          {(!stats?.upcomingPosts || stats.upcomingPosts.length === 0) ? (
            <div className="py-8 text-center"><div className="w-10 h-10 bg-surface-50 rounded-full flex items-center justify-center mx-auto mb-2"><FileText className="w-5 h-5 text-text-disabled" /></div><p className="text-text-secondary text-xs font-medium">No events scheduled.</p></div>
          ) : (
            <div className="space-y-2">
              {stats.upcomingPosts.slice(0, 4).map(post => {
                const client = clients.find(c => c.id === post.client_id);
                return (
                  <div key={post.id} className="group flex items-center gap-3 p-3 rounded-xl bg-surface-50 border border-transparent hover:border-black/5 hover:bg-white hover:shadow-sm transition-all">
                    <div className="w-8 h-8 rounded-lg bg-white border border-black/5 flex items-center justify-center text-xs font-bold text-white overflow-hidden shrink-0" style={{ backgroundColor: client?.color || '#0a66c2' }}>
                      {client?.profile_picture_url ? <img src={`http://localhost:3001${client.profile_picture_url}`} className="w-full h-full object-cover" /> : post.client_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-text-primary truncate">{post.caption || 'Untitled Post'}</p>
                      <p className="text-[10px] text-text-secondary flex items-center gap-1 mt-0.5"><Briefcase className="w-2.5 h-2.5" /> {post.client_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-semibold text-text-primary">{post.scheduled_date ? format(new Date(post.scheduled_date), 'MMM d') : '-'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="card p-4 bg-white border border-black/[0.05]">
          <h3 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-1.5"><Bell className="w-4 h-4 text-orange-500" /> Notifications</h3>
          {(!stats?.alerts || stats.alerts.length === 0) ? (
            <div className="py-8 text-center"><CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-20" /><p className="text-text-secondary text-xs font-medium">All clear.</p></div>
          ) : (
            <div className="space-y-3">
              {stats.alerts.slice(0, 5).map(alert => (
                <div key={alert.id} className="relative pl-4 py-0.5 border-l-2 border-orange-200">
                  <div className="absolute top-1/2 -left-[4px] -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-orange-500" />
                  <p className="text-xs font-semibold text-text-primary">{alert.message}</p>
                  <p className="text-[10px] font-medium text-orange-600 mt-0.5">{alert.client_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
