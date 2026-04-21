import { useState, useEffect } from 'react';
import { Bell, Menu, Search } from 'lucide-react';
import { alerts as alertsApi } from '../services/api';

export default function TopBar({ onToggleSidebar, title }) {
  const [alertCount, setAlertCount] = useState(0);
  const [showAlerts, setShowAlerts] = useState(false);
  const [alertList, setAlertList] = useState([]);

  useEffect(() => {
    alertsApi.check().catch(() => {});
    alertsApi.getAll().then(res => {
      const unread = res.data.filter(a => !a.is_read);
      setAlertCount(unread.length);
      setAlertList(unread.slice(0, 8));
    }).catch(() => {});
  }, []);

  const dismissAll = async () => {
    await alertsApi.dismissAll();
    setAlertCount(0);
    setAlertList([]);
    setShowAlerts(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-dark-900/80 backdrop-blur-xl border-b border-white/[0.06] px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button onClick={onToggleSidebar} className="p-2 rounded-lg hover:bg-dark-700 transition-colors lg:hidden">
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button onClick={() => setShowAlerts(!showAlerts)} className="relative p-2 rounded-lg hover:bg-dark-700 transition-colors">
            <Bell className="w-5 h-5 text-dark-200" />
            {alertCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full text-[10px] font-bold flex items-center justify-center">{alertCount}</span>}
          </button>
          {showAlerts && (
            <div className="absolute right-0 mt-2 w-80 glass-card p-0 animate-fadeIn">
              <div className="p-3 border-b border-white/[0.06] flex items-center justify-between">
                <span className="text-sm font-semibold">Notifications</span>
                {alertCount > 0 && <button onClick={dismissAll} className="text-xs text-matrix-500 hover:underline">Dismiss all</button>}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {alertList.length === 0 ? (
                  <p className="p-4 text-sm text-dark-200 text-center">No new alerts</p>
                ) : alertList.map(a => (
                  <div key={a.id} className="p-3 border-b border-white/[0.04] hover:bg-dark-700/50 text-sm">
                    <p className="text-dark-100">{a.message}</p>
                    <p className="text-xs text-dark-200 mt-1">{a.client_name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="w-8 h-8 rounded-full bg-matrix-500/20 flex items-center justify-center">
          <span className="text-sm font-bold text-matrix-500">A</span>
        </div>
      </div>
    </header>
  );
}
