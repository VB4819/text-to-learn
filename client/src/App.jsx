import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import Layout from './components/Layout';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import CoursePage from './pages/CoursePage';
import LessonPage from './pages/LessonPage';
import LessonByIdRedirect from './pages/LessonByIdRedirect';
import NotFound from './pages/NotFound';

function CourseAlias() {
  const { id } = useParams();
  return <Navigate to={`/courses/${id}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route
          path="courses/:courseId"
          element={
            <RequireAuth>
              <CoursePage />
            </RequireAuth>
          }
        />
        <Route
          path="courses/:courseId/module/:moduleIndex/lesson/:lessonIndex"
          element={
            <RequireAuth>
              <LessonPage />
            </RequireAuth>
          }
        />
        {/* short aliases from the UI-flow spec: /course/:id and /lesson/:id */}
        <Route path="course/:id" element={<CourseAlias />} />
        <Route
          path="lesson/:id"
          element={
            <RequireAuth>
              <LessonByIdRedirect />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
