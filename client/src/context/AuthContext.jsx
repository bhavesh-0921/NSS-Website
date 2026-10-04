import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi
      .me()
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const loginGoogle = useCallback(async (credential) => {
    const r = await authApi.loginGoogle(credential);
    setUser(r.user);
    return r.user;
  }, []);

  const loginSupabase = useCallback(async (accessToken) => {
    const r = await authApi.loginSupabase(accessToken);
    setUser(r.user);
    return r.user;
  }, []);

  const loginDev = useCallback(async (payload) => {
    const r = await authApi.loginDev(payload);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const r = await authApi.updateProfile(payload);
    setUser(r.user);
    return r.user;
  }, []);

  // Only `admin` reaches the operations console. `faculty` and `student` are the
  // same member tier, so neither is staff.
  const isStaff = Boolean(user && user.role === 'admin');

  return (
    <AuthContext.Provider value={{ user, loading, loginGoogle, loginSupabase, loginDev, logout, updateProfile, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
