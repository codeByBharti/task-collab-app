const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
  seedActors,
} = require('./helpers/testDb');

describe('Validation, Errors & Dashboard Stats', () => {
  let actors;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    actors = await seedActors();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('Validation & HTTP Error Handling', () => {
    it('returns 400 for invalid ObjectId', async () => {
      const res = await request(app)
        .get('/api/projects/not-a-valid-id')
        .set('Authorization', `Bearer ${actors.admin.token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('returns 404 for missing record with valid ObjectId', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .get(`/api/projects/${missingId}`)
        .set('Authorization', `Bearer ${actors.admin.token}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 for missing required fields', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${actors.admin.token}`)
        .send({ description: 'Missing name' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.details.length).toBeGreaterThan(0);
    });

    it('returns 400 for invalid task status or priority', async () => {
      const projRes = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${actors.manager1.token}`)
        .send({ name: 'Validation Project' });

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${actors.manager1.token}`)
        .send({
          title: 'Bad Enum Task',
          project: projRes.body.data.project._id,
          status: 'archived',
          priority: 'urgent',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/dashboard/stats', () => {
    it('returns accurate role-scoped counts including overdue tasks', async () => {
      const { admin, manager1, manager2, member1, member2 } = actors;

      const p1 = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${manager1.token}`)
        .send({
          name: 'M1 Project',
          members: [member1.user._id.toString(), member2.user._id.toString()],
        });
      const p1Id = p1.body.data.project._id;

      const p2 = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${manager2.token}`)
        .send({
          name: 'M2 Project',
          members: [member2.user._id.toString()],
        });
      const p2Id = p2.body.data.project._id;

      const pastDate = new Date(Date.now() - 3 * 86400000).toISOString();
      const futureDate = new Date(Date.now() + 5 * 86400000).toISOString();

      // M1 project: 1 overdue todo (member1), 1 in-progress (member1), 1 completed (member2)
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${manager1.token}`)
        .send({
          title: 'Overdue Task',
          project: p1Id,
          assignee: member1.user._id.toString(),
          status: 'todo',
          dueDate: pastDate,
        });
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${manager1.token}`)
        .send({
          title: 'Active Task',
          project: p1Id,
          assignee: member1.user._id.toString(),
          status: 'in-progress',
          dueDate: futureDate,
        });
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${manager1.token}`)
        .send({
          title: 'Done Task',
          project: p1Id,
          assignee: member2.user._id.toString(),
          status: 'completed',
          dueDate: pastDate,
        });

      // M2 project: 1 todo (member2)
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${manager2.token}`)
        .send({
          title: 'M2 Open Task',
          project: p2Id,
          assignee: member2.user._id.toString(),
          status: 'todo',
          dueDate: futureDate,
        });

      const adminStats = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${admin.token}`);
      expect(adminStats.status).toBe(200);
      expect(adminStats.body.data).toMatchObject({
        totalProjects: 2,
        openTasks: 2,
        inProgressTasks: 1,
        completedTasks: 1,
        overdueTasks: 1,
      });

      const m1Stats = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${manager1.token}`);
      expect(m1Stats.body.data).toMatchObject({
        totalProjects: 1,
        openTasks: 1,
        inProgressTasks: 1,
        completedTasks: 1,
        overdueTasks: 1,
      });

      const u1Stats = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${member1.token}`);
      expect(u1Stats.body.data).toMatchObject({
        totalProjects: 1,
        openTasks: 1,
        inProgressTasks: 1,
        completedTasks: 0,
        overdueTasks: 1,
      });
    });
  });
});
