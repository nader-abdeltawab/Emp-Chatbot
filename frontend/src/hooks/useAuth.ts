import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { getCurrentUser } from '../services/authService';
import toast from 'react-hot-toast';

export function useAuthGuard() {
  const navigate = useNavigate();
  const { isAuthenticated, token, setAuth, clearAuth, setCheckingAuth, isCheckingAuth } = useAuthStore();

  useEffect(() => {
    const bootstrap = async () => {
      if (!token || isAuthenticated) return;
      try {
        setCheckingAuth(true);
        const user = await getCurrentUser();
        setAuth(user, token);
      } catch {
        clearAuth();
        navigate('/login', { replace: true });
      } finally {
        setCheckingAuth(false);
      }
    };
    void bootstrap();
  }, [token, isAuthenticated, setAuth, clearAuth, setCheckingAuth, navigate]);

  const logout = () => {
    clearAuth();
    toast.success('Logged out');
    navigate('/login');
  };

  return {
    isAuthenticated,
    isCheckingAuth,
    logout,
  };
}

