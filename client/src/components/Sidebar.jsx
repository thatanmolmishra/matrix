import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Users, FileText, Calendar, BarChart3, Library, ListTodo, Tag, FileBarChart, LogOut, Briefcase, ChevronLeft, ChevronRight, Wallet, FileEdit, X } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/notes', icon: FileEdit, label: 'Client Notes' },
  { to: '/money-matters', icon: Wallet, label: 'Money Matters' },
  { to: '/posts', icon: FileText, label: 'Posts' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/content-library', icon: Library, label: 'Content Library' },
  { to: '/tasks', icon: ListTodo, label: 'Tasks' },
  { to: '/tags', icon: Tag, label: 'Tags' },
  { to: '/reports', icon: FileBarChart, label: 'Reports' },
];

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { logout } = useAuth();

  const handleNavClick = () => {
    // Close sidebar on mobile after navigation
    if (mobileOpen && onMobileClose) onMobileClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-screen bg-white border-r border-black/[0.08] z-50 transition-all duration-300 flex flex-col
        ${/* Desktop: show based on collapsed state */''}
        ${collapsed ? 'lg:w-[60px]' : 'lg:w-[220px]'}
        ${/* Mobile: slide in/out */''}
        ${mobileOpen ? 'w-[260px] translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        <div className="px-3 py-3 border-b border-black/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-linkedin-500 flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            {(!collapsed || mobileOpen) && <span className="text-sm font-bold text-text-primary tracking-tight">Matrix</span>}
          </div>
          {/* Desktop collapse toggle */}
          <button onClick={onToggle} className="p-1 rounded-lg hover:bg-surface-100 transition-colors text-text-secondary hidden lg:block">
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
          {/* Mobile close button */}
          <button onClick={onMobileClose} className="p-1 rounded-lg hover:bg-surface-100 transition-colors text-text-secondary lg:hidden">
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={handleNavClick}
              className={({ isActive }) => `flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-linkedin-50 text-linkedin-500 font-semibold'
                  : 'text-text-secondary hover:bg-surface-100 hover:text-text-primary'
              }`}>
              <item.icon className="w-4 h-4 shrink-0" />
              {(!collapsed || mobileOpen) && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="px-2 py-2 border-t border-black/[0.06]">
          <button onClick={logout} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-red-500 rounded-lg hover:bg-red-50 transition-all duration-200 w-full">
            <LogOut className="w-4 h-4 shrink-0" />
            {(!collapsed || mobileOpen) && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
