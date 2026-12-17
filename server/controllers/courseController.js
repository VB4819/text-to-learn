import * as courses from '../services/courseService.js';

// Express 5 forwards rejected promises to the error handler, so no try/catch needed.

export async function generateCourse(req, res) {
  const course = await courses.createCourseFromTopic(req.valid.body.topic, req.user.sub);
  res.status(201).json({ course });
}

export async function listMyCourses(req, res) {
  res.json({ courses: await courses.listCourses(req.user.sub) });
}

export async function getCourse(req, res) {
  res.json({ course: await courses.getCourseTree(req.valid.params.id, req.user.sub) });
}

export async function deleteCourse(req, res) {
  await courses.deleteOwnedCourse(req.valid.params.id, req.user.sub);
  res.status(204).end();
}
