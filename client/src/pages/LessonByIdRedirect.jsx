import { Navigate, useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAsync } from '../hooks/useAsync';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

/** /lesson/:id -> canonical /courses/:courseId/module/:m/lesson/:l */
export default function LessonByIdRedirect() {
  const { id } = useParams();
  const api = useApi();
  const { data, error, loading, reload } = useAsync(() => api.getLesson(id), [api, id]);

  if (loading) return <LoadingSpinner label="Opening lesson…" />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const { course, navigation } = data;
  return <Navigate replace to={`/courses/${course._id}/module/${navigation.moduleIndex}/lesson/${navigation.lessonIndex}`} />;
}
