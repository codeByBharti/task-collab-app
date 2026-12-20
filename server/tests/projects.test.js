const request = require('supertest');
const app = require('../src/app');
const Task = require('../src/models/Task');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
  seedActors,
} = require('./helpers/testDb');

describe('Projects API, Roles, Membership & Visibility', () => {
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

  it('forbids a member from creating a project (403)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${actors.member1.token}`)
      .send({ name: 'Unauthorized Project' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows admin to create a project with owner=manager1 and members; manager1 sees it', async () => {
    const { admin, manager1, member1, member2 } = actors;

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Alpha Project',
        description: 'Owned by manager1',
        status: 'active',
        owner: manager1.user._id.toString(),
        members: [member1.user._id.toString(), member2.user._id.toString()],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.project.owner._id).toBe(manager1.user._id.toString());
    expect(createRes.body.data.project.createdBy._id).toBe(admin.user._id.toString());
    const memberIds = createRes.body.data.project.members.map((m) => m._id).sort();
    expect(memberIds).toEqual(
      [member1.user._id.toString(), member2.user._id.toString()].sort()
    );

    const m1List = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`);

    expect(m1List.status).toBe(200);
    expect(m1List.body.data.projects).toHaveLength(1);
    expect(m1List.body.data.projects[0]._id).toBe(createRes.body.data.project._id);
  });

  it('forbids manager2 from viewing or editing manager1 project (403)', async () => {
    const { manager1, manager2, member1 } = actors;

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        name: 'Manager1 Project',
        members: [member1.user._id.toString()],
      });

    const projectId = createRes.body.data.project._id;

    const viewRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${manager2.token}`);
    expect(viewRes.status).toBe(403);

    const editRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${manager2.token}`)
      .send({ name: 'Hijacked Name' });
    expect(editRes.status).toBe(403);
  });

  it('allows admin to edit any project', async () => {
    const { admin, manager1 } = actors;

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({ name: 'Original Name' });

    const projectId = createRes.body.data.project._id;

    const editRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Updated By Admin', status: 'on-hold' });

    expect(editRes.status).toBe(200);
    expect(editRes.body.data.project.name).toBe('Updated By Admin');
    expect(editRes.body.data.project.status).toBe('on-hold');
  });

  it('returns populated project members exactly matching assigned members', async () => {
    const { admin, manager1, member1, member2 } = actors;

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Populated Project',
        owner: manager1.user._id.toString(),
        members: [member1.user._id.toString(), member2.user._id.toString()],
      });

    const projectId = createRes.body.data.project._id;

    const detailRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${manager1.token}`);

    expect(detailRes.status).toBe(200);
    const members = detailRes.body.data.project.members;
    expect(members).toHaveLength(2);
    expect(members.map((m) => m.email).sort()).toEqual([
      member1.user.email,
      member2.user.email,
    ]);
  });

  it('unassigns tasks when a member is removed from the project', async () => {
    const { manager1, member1 } = actors;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        name: 'Removal Project',
        members: [member1.user._id.toString()],
      });
    const projectId = projRes.body.data.project._id;

    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        title: 'Assigned Task',
        project: projectId,
        assignee: member1.user._id.toString(),
      });
    const taskId = taskRes.body.data.task._id;

    const removeRes = await request(app)
      .delete(`/api/projects/${projectId}/members/${member1.user._id}`)
      .set('Authorization', `Bearer ${manager1.token}`);

    expect(removeRes.status).toBe(200);
    expect(removeRes.body.data.project.members).toHaveLength(0);

    const updatedTask = await Task.findById(taskId);
    expect(updatedTask.assignee).toBeNull();
  });

  it('isolates project visibility for members and returns 403 on direct access for non-members', async () => {
    const { manager1, member1, member2, member3 } = actors;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        name: 'Scoped Project',
        members: [member1.user._id.toString(), member2.user._id.toString()],
      });
    const projectId = projRes.body.data.project._id;

    const m1List = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${member1.token}`);
    expect(m1List.body.data.projects).toHaveLength(1);

    const m3List = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${member3.token}`);
    expect(m3List.body.data.projects).toHaveLength(0);

    const m3Direct = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${member3.token}`);
    expect(m3Direct.status).toBe(403);
  });

  it('cascades task deletion when deleting a project', async () => {
    const { manager1, member1 } = actors;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        name: 'Cascade Project',
        members: [member1.user._id.toString()],
      });
    const projectId = projRes.body.data.project._id;

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${manager1.token}`)
      .send({
        title: 'Task To Cascade Delete',
        project: projectId,
        assignee: member1.user._id.toString(),
      });

    const delRes = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${manager1.token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deletedTasksCount).toBe(1);
    expect(await Task.countDocuments({ project: projectId })).toBe(0);
  });
});
