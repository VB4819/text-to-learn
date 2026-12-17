import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

/** Protects a route: sends signed-out users to Auth0 and brings them back afterwards. */
export default function RequireAuth({ children }) {
  const { isLoading, isAuthenticated, login } = useAppAuth();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) login(location.pathname);
  }, [isLoading, isAuthenticated, login, location.pathname]);

  if (isLoading || !isAuthenticated) return <LoadingSpinner label="Checking your session…" />;
  return children;
}
