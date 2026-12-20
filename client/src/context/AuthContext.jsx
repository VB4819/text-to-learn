import { createContext, useContext, useMemo } from 'react';
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';

const domain = import.meta.env.VITE_AUTH0_DOMAIN;
const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

export const isDevAuth = !domain || !clientId;

const AuthContext = createContext(null);

/**
 * One auth interface for the whole app:
 * { isLoading, isAuthenticated, user, login, logout, getToken, isDevAuth }
 * Backed by Auth0, or by a fake local user when Auth0 isn't configured yet.
 */
export function AppAuthProvider({ children }) {
  const navigate = useNavigate();

  if (isDevAuth) {
    return <DevAuthBridge>{children}</DevAuthBridge>;
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience,
        scope: 'openid profile email offline_access',
      }}
      // refresh tokens + localStorage keep users logged in across reloads (silent refresh)
      useRefreshTokens
      useRefreshTokensFallback
      cacheLocation="localstorage"
      onRedirectCallback={(appState) => navigate(appState?.returnTo || '/', { replace: true })}
    >
      <Auth0Bridge>{children}</Auth0Bridge>
    </Auth0Provider>
  );
}

function Auth0Bridge({ children }) {
  const { isLoading, isAuthenticated, user, loginWithRedirect, logout, getAccessTokenSilently } = useAuth0();

  const value = useMemo(
    () => ({
      isDevAuth: false,
      isLoading,
      isAuthenticated,
      user,
      login: (returnTo = window.location.pathname) =>
        loginWithRedirect({ appState: { returnTo } }),
      signup: () =>
        loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } }),
      logout: () => logout({ logoutParams: { returnTo: window.location.origin } }),
      getToken: () => getAccessTokenSilently({ authorizationParams: { audience } }),
    }),
    [isLoading, isAuthenticated, user, loginWithRedirect, logout, getAccessTokenSilently]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const DEV_USER = { name: 'Local Developer', email: 'dev@localhost', picture: '' };

function DevAuthBridge({ children }) {
  const value = useMemo(
    () => ({
      isDevAuth: true,
      isLoading: false,
      isAuthenticated: true,
      user: DEV_USER,
      login: () => {},
      signup: () => {},
      logout: () => {},
      getToken: async () => null,
    }),
    []
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAppAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAppAuth must be used inside <AppAuthProvider>');
  return ctx;
}
