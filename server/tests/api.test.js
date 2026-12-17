/**
 * HTTP-level tests.
 * - Without MONGO_TEST_URI: checks health, auth and validation (no DB needed).
 * - With MONGO_TEST_URI (set in CI via a MongoDB service container): also runs
 *   the full generate -> list -> open lesson -> delete flow in template mode.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AUTH_DISABLED = 'true';
process.env.GEMINI_API_KEY = ''; // force the template engine
process.env.YOUTUBE_API_KEY = '';

const { default: request } = await import('supertest');
const { createApp } = await import('../app.js');
const app = createApp();

test('GET /api/health reports modes', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.aiMode, 'template');
  assert.equal(res.body.authMode, 'dev-bypass');
});

test('unknown routes return JSON 404', async () => {
  const res = await request(app).get('/api/nope').expect(404);
  assert.match(res.body.error, /not found/i);
});

test('generate validates the topic', async () => {
  const res = await request(app).post('/api/courses/generate').send({ topic: 'x' }).expect(400);
  assert.match(res.body.error, /at least 3/);
  await request(app).post('/api/courses/generate').send({}).expect(400);
});

test('invalid ids are rejected before touching the DB', async () => {
  await request(app).get('/api/courses/not-an-id').expect(400);
  await request(app).get('/api/lessons/123').expect(400);
});

test('youtube search without a key returns 503', async () => {
  const res = await request(app).get('/api/youtube').query({ query: 'react hooks' }).expect(503);
  assert.match(res.body.error, /YOUTUBE_API_KEY/);
});

test('disallowed CORS origins are rejected', async () => {
  await request(app).get('/api/health').set('Origin', 'https://evil.example').expect(403);
});

const mongoUri = process.env.MONGO_TEST_URI;

test('full course flow against MongoDB', { skip: !mongoUri && 'MONGO_TEST_URI not set' }, async (t) => {
  const { connectDB, disconnectDB } = await import('../config/db.js');
  const mongoose = (await import('mongoose')).default;
  await connectDB(mongoUri);
  await mongoose.connection.dropDatabase();
  t.after(disconnectDB);

  const created = await request(app)
    .post('/api/courses/generate')
    .send({ topic: 'Intro to React Hooks' })
    .expect(201);
  const course = created.body.course;
  assert.ok(course._id);
  assert.ok(course.modules.length >= 3);
  assert.ok(course.modules[0].lessons.length >= 3);
  assert.equal(course.modules[0].lessons[0].isEnriched, false);

  const list = await request(app).get('/api/courses').expect(200);
  assert.equal(list.body.courses.length, 1);
  assert.equal(list.body.courses[0].moduleCount, course.modules.length);

  const byIndex = await request(app).get(`/api/courses/${course._id}/modules/0/lessons/1`).expect(200);
  assert.equal(byIndex.body.lesson.isEnriched, true);
  assert.ok(byIndex.body.lesson.content.length > 3);
  assert.equal(byIndex.body.navigation.prev.lessonIndex, 0);
  assert.equal(byIndex.body.navigation.next.lessonIndex, 2);

  const lessonId = byIndex.body.lesson._id;
  const again = await request(app).get(`/api/lessons/${lessonId}`).expect(200);
  assert.deepEqual(again.body.lesson.content, byIndex.body.lesson.content);

  const hinglish = await request(app).get(`/api/lessons/${lessonId}/hinglish`).expect(200);
  assert.match(hinglish.body.text, /seekhenge/);

  await request(app).post(`/api/lessons/${lessonId}/hinglish-audio`).send({}).expect(503);
  await request(app).get(`/api/courses/${course._id}/modules/9/lessons/0`).expect(404);

  await request(app).delete(`/api/courses/${course._id}`).expect(204);
  await request(app).get(`/api/courses/${course._id}`).expect(404);
  await request(app).get(`/api/lessons/${lessonId}`).expect(404);
});

