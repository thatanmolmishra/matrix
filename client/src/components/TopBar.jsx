import { useState, useEffect, useRef } from 'react';
import { Bell, Menu, ChevronDown, Building2 } from 'lucide-react';
import { alerts as alertsApi } from '../services/api';
import { useClient } from '../contexts/ClientContext';

export default function TopBar({ onToggleSidebar, onDesktopToggle, title }) {
  const [alertCount, setAlertCount] = useState(0);
  const [showAlerts, setShowAlerts] = useState(false);
  const [alertList, setAlertList] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    alertsApi.check().catch(() => {});
    alertsApi.getAll().then(res => {
      const unread = res.data.filter(a => !a.is_read);
      setAlertCount(unread.length);
      setAlertList(unread.slice(0, 8));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowAlerts(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dismissAll = async () => {
    await alertsApi.dismissAll();
    setAlertCount(0);
    setAlertList([]);
    setShowAlerts(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-black/[0.08] px-3 sm:px-5 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile hamburger — always visible on mobile */}
        <button onClick={onToggleSidebar} className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors lg:hidden">
          <Menu className="w-5 h-5 text-text-secondary" />
        </button>
        {/* Desktop sidebar toggle */}
        <button onClick={onDesktopToggle} className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors hidden lg:block">
          <Menu className="w-4 h-4 text-text-secondary" />
        </button>
        <h1 className="text-sm sm:text-base font-semibold text-text-primary truncate">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications */}
        <div className="relative" ref={dropdownRef}>
          <button onClick={() => setShowAlerts(!showAlerts)} className="relative p-1.5 sm:p-2 rounded-lg hover:bg-surface-100 transition-colors">
            <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-text-secondary" />
            {alertCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 rounded-full text-[8px] sm:text-[10px] font-bold text-white flex items-center justify-center">{alertCount > 9 ? '9+' : alertCount}</span>}
          </button>
          {showAlerts && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-lg shadow-xl border border-black/[0.08] animate-scaleIn origin-top-right overflow-hidden max-h-[70vh]">
              <div className="p-3 border-b border-black/[0.06] flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary">Notifications</span>
                {alertCount > 0 && <button onClick={dismissAll} className="text-xs text-linkedin-500 hover:underline font-medium">Dismiss all</button>}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {alertList.length === 0 ? (
                  <p className="p-4 text-sm text-text-secondary text-center">No new alerts</p>
                ) : alertList.map(a => (
                  <div key={a.id} className="p-3 border-b border-black/[0.04] hover:bg-surface-100 text-sm transition-colors">
                    <p className="text-text-primary text-xs sm:text-sm">{a.message}</p>
                    <p className="text-[10px] sm:text-xs text-text-secondary mt-1">{a.client_name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-linkedin-500 flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-linkedin-200 transition-all">
          <span className="text-xs sm:text-sm font-bold text-white">K</span>
        </div>
      </div>
    </header>
  );
}
