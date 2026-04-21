import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analytics, clients as clientsApi } from '../services/api';
import { Users, FileText, TrendingUp, ListTodo, Bell, Calendar, ArrowUpRight, Zap } from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analytics.getDashboardStats().then(res => { setStats(res.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin" /></div>;

  const statCards = [
    { label: 'Total Clients', value: stats?.totalClients || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Posts This Month', value: stats?.postsThisMonth || 0, icon: FileText, color: 'text-matrix-500', bg: 'bg-matrix-500/10' },
    { label: 'Total Followers', value: (stats?.totalFollowers || 0).toLocaleString(), icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Pending Tasks', value: stats?.pendingTasks || 0, icon: ListTodo, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black">
            <span className="text-matrix-500 glow-text">Matrix</span> Overview
          </h2>
          <p className="text-dark-200 mt-1">Welcome back. Here's your command center.</p>
        </div>
        <Link to="/clients" className="btn-primary flex items-center gap-2"><Zap className="w-4 h-4" />Add Client</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="glass-card-hover p-5 animate-fadeIn" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-dark-300" />
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-sm text-dark-200 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4 flex items-center gap-2"><Calendar className="w-4 h-4 text-matrix-500" />Upcoming Posts</h3>
          {(!stats?.upcomingPosts || stats.upcomingPosts.length === 0) ? (
            <p className="text-dark-300 text-sm py-6 text-center">No upcoming posts scheduled</p>
          ) : (
            <div className="space-y-2">
              {stats.upcomingPosts.map(post => (
                <div key={post.id} className="flex items-center gap-3 p-3 rounded-lg bg-dark-900/50 hover:bg-dark-700/50 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-matrix-500 shadow-[0_0_6px_rgba(0,255,65,0.5)]" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{post.caption?.substring(0, 60) || 'Untitled'}</p>
                    <p className="text-xs text-dark-200">{post.client_name}</p>
                  </div>
                  <span className="text-xs text-dark-200 shrink-0">{post.scheduled_date ? format(new Date(post.scheduled_date), 'MMM d') : '-'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-4 flex items-center gap-2"><Bell className="w-4 h-4 text-amber-400" />Recent Alerts</h3>
          {(!stats?.alerts || stats.alerts.length === 0) ? (
            <p className="text-dark-300 text-sm py-6 text-center">All clear — no alerts</p>
          ) : (
            <div className="space-y-2">
              {stats.alerts.map(alert => (
                <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-dark-900/50">
                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                  <div>
                    <p className="text-sm">{alert.message}</p>
                    <p className="text-xs text-dark-200 mt-0.5">{alert.client_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
