import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Briefcase } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  if (user) { navigate('/'); return null; }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError('Invalid username or password');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white sm:bg-[#F3F2EF]">
      {/* LinkedIn standard header */}
      <header className="py-6 px-10 flex items-center bg-white sm:bg-transparent">
        <h1 className="text-[#0A66C2] font-bold text-3xl tracking-tight flex items-center gap-1">
          Matrix
          <Briefcase className="w-6 h-6 mt-1" />
        </h1>
      </header>

      <main className="flex-1 flex flex-col items-center pt-8 sm:pt-20 px-4">
        <div className="w-full max-w-[350px] bg-white sm:rounded-lg sm:shadow-[0_4px_12px_rgba(0,0,0,0.15)] p-0 sm:p-6 sm:border sm:border-[#e0e0e0]">
          <h1 className="text-3xl font-semibold text-[#191919] mb-2 leading-tight">Sign in</h1>
          <p className="text-sm text-[#666666] mb-6">Stay updated on your professional world</p>

          {error && (
            <div className="mb-4 p-3 bg-[#FDECEE] border border-[#CC1016] rounded text-[#CC1016] text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full px-3 py-3 bg-white border border-[#191919] hover:border-black rounded-[4px] text-sm text-[#191919] placeholder:text-[#666] focus:outline-none focus:border-[#0A66C2] focus:ring-1 focus:ring-[#0A66C2] transition-colors"
                placeholder="Email or phone"
                required
                autoFocus
              />
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-3 py-3 bg-white border border-[#191919] hover:border-black rounded-[4px] text-sm text-[#191919] placeholder:text-[#666] focus:outline-none focus:border-[#0A66C2] focus:ring-1 focus:ring-[#0A66C2] pr-12 transition-colors"
                placeholder="Password"
                required
              />
              <button 
                type="button" 
                onClick={() => setShowPw(!showPw)} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0A66C2] font-semibold text-sm hover:underline"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
            
            <a href="#" className="inline-block text-[#0A66C2] font-semibold text-sm hover:underline mt-1 w-full">Forgot password?</a>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0A66C2] hover:bg-[#004182] text-white rounded-full py-3.5 text-base font-semibold mt-6 transition-colors duration-200"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-4 text-sm text-[#666]">
            <div className="h-px bg-[#e0e0e0] flex-1"></div>
            <span>or</span>
            <div className="h-px bg-[#e0e0e0] flex-1"></div>
          </div>
          
          <button type="button" className="w-full mt-6 border border-[#666] hover:bg-[#f5f5f5] text-[#666] hover:border-black hover:text-black rounded-full py-2 flex justify-center items-center gap-2 font-medium transition-colors">
            Sign in with a one-time link
          </button>
        </div>

        <p className="mt-8 text-sm text-[#191919]">
          New to Matrix? <a href="#" className="font-semibold text-[#0A66C2] hover:underline">Join now</a>
        </p>
      </main>
      
      {/* Footer */}
      <footer className="w-full p-4 flex justify-center items-center gap-6 text-xs text-[#666] flex-wrap mt-auto bg-white sm:bg-transparent">
        <span className="flex items-center gap-1 font-semibold text-black"><Briefcase className="w-3 h-3"/> Matrix © 2026</span>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">User Agreement</a>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">Privacy Policy</a>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">Community Guidelines</a>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">Cookie Policy</a>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">Copyright Policy</a>
        <a href="#" className="hover:underline hover:text-[#0A66C2]">Guest Controls</a>
      </footer>
    </div>
  );
}
