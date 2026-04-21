import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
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
    <div className="min-h-screen flex items-center justify-center bg-dark-900">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-matrix-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-dark-200 text-sm">Loading Matrix...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pageTitles = { '/': 'Dashboard', '/clients': 'Clients', '/posts': 'Posts', '/calendar': 'Calendar', '/analytics': 'Analytics', '/content-library': 'Content Library', '/tasks': 'Tasks', '/tags': 'Tags', '/reports': 'Reports' };
  const currentPath = window.location.pathname;
  const title = pageTitles[currentPath] || 'Matrix';

  return (
    <div className="min-h-screen bg-dark-900">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'ml-[70px]' : 'ml-[250px]'}`}>
        <TopBar onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} title={title} />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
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
      <Toaster position="bottom-right" toastOptions={{ style: { background:'#12121a', color:'#e4e4e7', border:'1px solid rgba(255,255,255,0.06)', borderRadius:'12px', fontSize:'14px' }, success: { iconTheme: { primary:'#00ff41', secondary:'#0a0a0f' } } }} />
    </AuthProvider>
  );
}
