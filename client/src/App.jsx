import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ClientProvider } from './contexts/ClientContext';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ClientTabs from './components/ClientTabs';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientNotes from './pages/ClientNotes';
import MoneyMatters from './pages/MoneyMatters';
import Posts from './pages/Posts';
import CalendarPage from './pages/CalendarPage';
import Analytics from './pages/Analytics';
import ContentLibrary from './pages/ContentLibrary';
import Tasks from './pages/Tasks';
import Tags from './pages/Tags';
import Reports from './pages/Reports';

function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-100">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-3 border-linkedin-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-text-secondary text-sm">Loading Matrix...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pageTitles = { '/': 'Dashboard', '/clients': 'Clients', '/notes': 'Client Notes', '/money-matters': 'Money Matters', '/posts': 'Posts', '/calendar': 'Calendar', '/analytics': 'Analytics', '/content-library': 'Content Library', '/tasks': 'Tasks', '/tags': 'Tags', '/reports': 'Reports' };
  const currentPath = window.location.pathname;
  const title = pageTitles[currentPath] || 'Matrix';

  return (
    <ClientProvider>
      <div className="min-h-screen w-full bg-surface-100 overflow-x-hidden relative">
        <Sidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />
        {/* Main content: full width on mobile, margin-left on desktop */}
        <div className={`transition-all duration-300 flex flex-col min-h-screen min-w-0 ml-0 ${sidebarCollapsed ? 'lg:ml-[60px]' : 'lg:ml-[220px]'}`}>
          <TopBar 
            onToggleSidebar={() => setMobileMenuOpen(!mobileMenuOpen)} 
            onDesktopToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={title} 
          />
          <ClientTabs />
          <main className="p-3 sm:p-4 flex-1 overflow-x-hidden overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </ClientProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/notes" element={<ClientNotes />} />
            <Route path="/money-matters" element={<MoneyMatters />} />
            <Route path="/posts" element={<Posts />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/content-library" element={<ContentLibrary />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/tags" element={<Tags />} />
            <Route path="/reports" element={<Reports />} />
          </Route>
        </Routes>
      </Router>
      <Toaster position="bottom-center" toastOptions={{
        style: {
          background: '#ffffff',
          color: '#191919',
          border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: '12px',
          fontSize: '13px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          maxWidth: '90vw',
        },
        success: { iconTheme: { primary: '#0a66c2', secondary: '#ffffff' } }
      }} />
    </AuthProvider>
  );
}
