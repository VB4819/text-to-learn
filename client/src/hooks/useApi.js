import { useCallback, useMemo } from 'react';
import { http } from '../utils/api';
import { useAppAuth } from '../context/AuthContext';

/** API client that attaches the Auth0 access token to every request. */
export function useApi() {
  const { getToken } = useAppAuth();

  const request = useCallback(
    async (config) => {
      const token = await getToken();
      const headers = { ...(config.headers || {}) };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await http.request({ ...config, headers });
      return res.data;
    },
    [getToken]
  );

  return useMemo(
    () => ({
      generateCourse: (topic) => request({ method: 'post', url: '/courses/generate', data: { topic } }),
      listCourses: () => request({ url: '/courses' }),
      getCourse: (id) => request({ url: `/courses/${id}` }),
      deleteCourse: (id) => request({ method: 'delete', url: `/courses/${id}` }),
      getLessonByIndex: (courseId, moduleIndex, lessonIndex) =>
        request({ url: `/courses/${courseId}/modules/${moduleIndex}/lessons/${lessonIndex}` }),
      getLesson: (id) => request({ url: `/lessons/${id}` }),
      regenerateLesson: (id) => request({ method: 'post', url: `/lessons/${id}/regenerate` }),
      getHinglishText: (id) => request({ url: `/lessons/${id}/hinglish` }),
      getHinglishAudio: (id, voiceName) =>
        request({
          method: 'post',
          url: `/lessons/${id}/hinglish-audio`,
          data: voiceName ? { voiceName } : {},
          responseType: 'blob',
          timeout: 180_000,
        }),
      searchYoutube: (query) => request({ url: '/youtube', params: { query } }),
    }),
    [request]
  );
}
