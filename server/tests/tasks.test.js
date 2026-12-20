const request = require('supertest');
const app = require('../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
  seedActors,
} = require('./helpers/testDb');

describe('Tasks API, Assignment Rules & Task Visibility', () => {
  let actors;
  let projectId;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    actors = await seedActors();

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${actors.manager1.token}`)
      .send({
        name: 'Task Flow Project',
        members: [
          actors.member1.user._id.toString(),
          actors.member2.user._id.toString(),
        ],
      });
    projectId = projRes.body.data.project._id;
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('forbids a member from creating a task (403)', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${actors.member1.token}`)
      .send({ title: 'Blocked Task', project: projectId });

    expect(res.status).toBe(403);
  });

  it('rejects assigning a task to a user who is not a project member (400)', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${actors.manager1.token}`)
      .send({
        title: 'Invalid Assignee Task',
        project: projectId,
        assignee: actors.member3.user._id.toString(),
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/member/i);
  });

  it('supports task creation, assignee status update, and blocks other members', async () => {
    const { manager1, member1, member2, member3 } = actors;

    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        title: 'Member1 Task',
        description: 'Only member1 can update status',
        project: projectId,
        assignee: member1.user._id.toString(),
        priority: 'high',
        status: 'todo',
      });

    expect(createRes.status).toBe(201);
    const taskId = createRes.body.data.task._id;

    // Assignee updates own task status -> OK
    const ownStatusRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${member1.token}`)
      .send({ status: 'in-progress' });

    expect(ownStatusRes.status).toBe(200);
    expect(ownStatusRes.body.data.task.status).toBe('in-progress');

    // Another member tries to update status -> 403
    const otherStatusRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${member2.token}`)
      .send({ status: 'completed' });

    expect(otherStatusRes.status).toBe(403);

    // Member tries to edit title via PUT -> 403
    const editTitleRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${member1.token}`)
      .send({ title: 'Changed By Member' });

    expect(editTitleRes.status).toBe(403);

    // Member visibility: member1 sees task, member2 does not, member3 gets 403 by id
    const m1Tasks = await request(app)
      .get(`/api/tasks?project=${projectId}`)
      .set('Authorization', `Bearer ${member1.token}`);
    expect(m1Tasks.body.data.tasks).toHaveLength(1);

    const m2Tasks = await request(app)
      .get(`/api/tasks?project=${projectId}`)
      .set('Authorization', `Bearer ${member2.token}`);
    expect(m2Tasks.body.data.tasks).toHaveLength(0);

    const m3Direct = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${member3.token}`);
    expect(m3Direct.status).toBe(403);
  });
});
