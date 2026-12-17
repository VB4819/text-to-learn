import { LogIn, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useAppAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';

export default function Topbar({ onMenu }) {
  const { isAuthenticated, isDevAuth, user, login, logout } = useAppAuth();
  const { theme, toggle } = useTheme();

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
      <button onClick={onMenu} className="btn btn-ghost px-2 lg:hidden" aria-label="Open navigation">
        <Menu className="size-5" />
      </button>
      <div className="flex-1" />
      <button
        onClick={toggle}
        className="btn btn-ghost px-2"
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      >
        {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
      {isAuthenticated ? (
        <div className="flex items-center gap-3">
          {user?.picture ? (
            <img src={user.picture} alt="" className="size-8 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">
              {(user?.name || '?').charAt(0).toUpperCase()}
            </span>
          )}
          <span className="hidden text-sm font-medium sm:inline">{user?.name}</span>
          {!isDevAuth && (
            <button onClick={logout} className="btn btn-ghost px-3" aria-label="Log out">
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          )}
        </div>
      ) : (
        <button onClick={() => login('/')} className="btn btn-primary">
          <LogIn className="size-4" /> Log in
        </button>
      )}
    </header>
  );
}
