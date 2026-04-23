import { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../services/api';

const AuthContext = createContext(null);

const VALID_USERNAME = 'wthkhushi';
const VALID_PASSWORD = 'khushikween';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('matrix_logged_in');
    const token = localStorage.getItem('matrix_token');
    if (isLoggedIn && token) {
      setUser({ username: VALID_USERNAME, name: 'Khushi' });
      setLoading(false);
    } else {
      localStorage.removeItem('matrix_logged_in');
      localStorage.removeItem('matrix_token');
      setLoading(false);
    }
  }, []);

    const login = async (username, password) => {
    if (username !== VALID_USERNAME || password !== VALID_PASSWORD) {
      throw new Error('Invalid credentials');
    }
    // Also login to the server to get a JWT token for API calls
    try {
      const res = await auth.login({ username: 'wthkhushi', password: 'khushikween' });
      localStorage.setItem('matrix_token', res.data.token);
    } catch (err) {
      // If server auth fails, still allow client login but API calls may fail
      console.warn('Server auth failed, using client-only auth');
    }
    localStorage.setItem('matrix_logged_in', 'true');
    setUser({ username, name: 'Khushi' });
  };

  const logout = () => {
    localStorage.removeItem('matrix_logged_in');
    localStorage.removeItem('matrix_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
