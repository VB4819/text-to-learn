import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useApi } from '../hooks/useApi';
import { useAppAuth } from './AuthContext';
import { errorMessage } from '../utils/api';

const CoursesContext = createContext(null);

/** The signed-in user's saved courses, shared by the sidebar and home page. */
export function CoursesProvider({ children }) {
  const api = useApi();
  const { isAuthenticated } = useAppAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const { courses } = await api.listCourses();
      setCourses(courses);
    } catch (err) {
      setError(await errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [api, isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const removeCourse = useCallback(
    async (id) => {
      await api.deleteCourse(id);
      setCourses((list) => list.filter((c) => c._id !== id));
    },
    [api]
  );

  return (
    <CoursesContext.Provider value={{ courses, loading, error, refresh, removeCourse }}>
      {children}
    </CoursesContext.Provider>
  );
}

export function useCourses() {
  const ctx = useContext(CoursesContext);
  if (!ctx) throw new Error('useCourses must be used inside <CoursesProvider>');
  return ctx;
}
