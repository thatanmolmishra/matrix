import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Users, FileText, Calendar, BarChart3, Library, ListTodo, Tag, Bell, FileBarChart, LogOut, Zap } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/posts', icon: FileText, label: 'Posts' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/content-library', icon: Library, label: 'Content Library' },
  { to: '/tasks', icon: ListTodo, label: 'Tasks' },
  { to: '/tags', icon: Tag, label: 'Tags' },
  { to: '/reports', icon: FileBarChart, label: 'Reports' },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { logout } = useAuth();
  return (
    <aside className={`fixed left-0 top-0 h-screen bg-dark-800/90 backdrop-blur-xl border-r border-white/[0.06] z-40 transition-all duration-300 flex flex-col ${collapsed ? 'w-[70px]' : 'w-[250px]'}`}>
      <div className="p-4 border-b border-white/[0.06] flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-matrix-500/20 flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-matrix-500" />
        </div>
        {!collapsed && <span className="text-lg font-bold text-matrix-500 glow-text tracking-wider">MATRIX</span>}
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${isActive ? 'bg-matrix-500/10 text-matrix-500 shadow-[inset_3px_0_0_#00ff41]' : 'text-dark-200 hover:bg-dark-700 hover:text-dark-100'}`}>
            <item.icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/[0.06]">
        <button onClick={logout} className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-400 rounded-lg hover:bg-red-500/10 transition-all duration-200 w-full">
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
