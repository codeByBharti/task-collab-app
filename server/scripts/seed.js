/**
 * Idempotent database seed script for TaskCollab.
 *
 * Usage:
 *   npm run seed
 *   npm run seed -- --reset-admin
 *
 * Security notes:
 * - Loads env via src/config/env.js (dotenv) and connects via src/config/db.js.
 * - Never prints MONGO_URI, JWT_SECRET, or SEED_ADMIN_PASSWORD.
 * - If no SEED_ADMIN_PASSWORD is set, generates a strong random password with
 *   crypto and prints it ONCE in the terminal without saving it to any file.
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');

const BCRYPT_SALT_ROUNDS = 12;
const DEFAULT_ADMIN_EMAIL = 'admin@taskcollab.demo';
// Shared demo password strictly for non-admin evaluation accounts.
const DEMO_PASSWORD = 'Demo@12345';

const RESET_ADMIN_FLAG = process.argv.includes('--reset-admin');

function isConfiguredValue(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Ignore unedited template placeholders such as "<PASTE_...>".
  if (trimmed.startsWith('<') && trimmed.endsWith('>')) return false;
  return true;
}

/**
 * Generates a cryptographically strong password containing uppercase,
 * lowercase, digits, and symbols using Node's crypto.randomInt.
 */
function generateStrongPassword(length = 20) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+?';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  while (chars.length < Math.max(length, 16)) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

function printOneTimePasswordBox(email, password, reason) {
  const width = 62;
  const border = '+' + '-'.repeat(width) + '+';
  const line = (text = '') => `| ${text.padEnd(width - 2)} |`;

  console.log('');
  console.log(border);
  console.log(line(reason.toUpperCase()));
  console.log(line());
  console.log(line(`Admin Email    : ${email}`));
  console.log(line(`Admin Password : ${password}`));
  console.log(line());
  console.log(line('WARNING: This generated password will NOT be shown again.'));
  console.log(line('Save it securely now. It is NOT written to any file.'));
  console.log(border);
  console.log('');
}

function daysFromNow(days) {
  const date = new Date();
  date.setUTCHours(17, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

async function seedAdmin() {
  const adminEmail = (
    isConfiguredValue(env.seedAdminEmail)
      ? env.seedAdminEmail
      : DEFAULT_ADMIN_EMAIL
  )
    .toLowerCase()
    .trim();

  if (!/^\S+@\S+\.\S{2,}$/.test(adminEmail)) {
    throw new Error(
      'SEED_ADMIN_EMAIL is not a valid email address (e.g. missing domain name after "@"). Fix it in server/.env or leave it blank to use admin@taskcollab.demo.'
    );
  }

  const existingAdmin = await User.findOne({ email: adminEmail });

  if (existingAdmin && !RESET_ADMIN_FLAG) {
    console.log(
      `Admin account already exists (${adminEmail}). Skipping password update.`
    );
    return existingAdmin;
  }

  const hasEnvPassword = isConfiguredValue(env.seedAdminPassword);
  const plainPassword = hasEnvPassword
    ? env.seedAdminPassword.trim()
    : generateStrongPassword(20);
  const passwordHash = await bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);

  if (existingAdmin && RESET_ADMIN_FLAG) {
    existingAdmin.passwordHash = passwordHash;
    existingAdmin.role = 'admin';
    existingAdmin.isActive = true;
    await existingAdmin.save();

    if (hasEnvPassword) {
      console.log(
        `Admin password reset for ${adminEmail} using SEED_ADMIN_PASSWORD from env.`
      );
    } else {
      printOneTimePasswordBox(
        adminEmail,
        plainPassword,
        'Admin Password Reset (Shown Once)'
      );
    }
    return existingAdmin;
  }

  const adminUser = await User.create({
    name: 'System Admin',
    email: adminEmail,
    passwordHash,
    role: 'admin',
    isActive: true,
  });

  if (hasEnvPassword) {
    console.log(
      `Created admin account (${adminEmail}) using SEED_ADMIN_PASSWORD from env.`
    );
  } else {
    printOneTimePasswordBox(
      adminEmail,
      plainPassword,
      'Generated Admin Credentials (Shown Once)'
    );
  }

  return adminUser;
}

async function ensureDemoUser({ name, email, role }, demoPasswordHash) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return existing;
  }

  return User.create({
    name,
    email: normalizedEmail,
    passwordHash: demoPasswordHash,
    role,
    isActive: true,
  });
}

async function seedDemoData() {
  const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_SALT_ROUNDS);

  const managersSpec = [
    { name: 'Priya Sharma', email: 'manager1@taskcollab.demo', role: 'manager' },
    { name: 'Daniel Brooks', email: 'manager2@taskcollab.demo', role: 'manager' },
  ];

  const membersSpec = [
    { name: 'Aarav Patel', email: 'member1@taskcollab.demo', role: 'member' },
    { name: 'Maya Lin', email: 'member2@taskcollab.demo', role: 'member' },
    { name: 'Sam Rivera', email: 'member3@taskcollab.demo', role: 'member' },
    { name: 'Hannah Kim', email: 'member4@taskcollab.demo', role: 'member' },
  ];

  const managers = await Promise.all(
    managersSpec.map((spec) => ensureDemoUser(spec, demoPasswordHash))
  );
  const members = await Promise.all(
    membersSpec.map((spec) => ensureDemoUser(spec, demoPasswordHash))
  );

  const [m1, m2] = managers;
  const [u1, u2, u3, u4] = members;

  const projectsSpec = [
    {
      name: 'Client Portal Redesign',
      description: 'Revamp the customer dashboard UI, responsive layout, and auth flows.',
      status: 'active',
      owner: m1._id,
      members: [u1._id, u2._id, u3._id],
      dueDate: daysFromNow(21),
    },
    {
      name: 'Mobile Sync API',
      description: 'Build reliable offline-first sync endpoints and indexing for mobile apps.',
      status: 'active',
      owner: m1._id,
      members: [u2._id, u4._id],
      dueDate: daysFromNow(30),
    },
    {
      name: 'Analytics Reporting Hub',
      description: 'Aggregate team productivity metrics and exportable compliance reports.',
      status: 'on-hold',
      owner: m2._id,
      members: [u1._id, u3._id, u4._id],
      dueDate: daysFromNow(45),
    },
  ];

  const projects = [];
  for (const spec of projectsSpec) {
    let project = await Project.findOne({ name: spec.name, owner: spec.owner });
    if (!project) {
      project = await Project.create({ ...spec, createdBy: spec.owner });
    } else if (!project.createdBy) {
      project.createdBy = project.owner;
      await project.save();
    }
    projects.push(project);
  }

  // Backfill createdBy for any other existing projects missing it.
  const projectsWithoutCreator = await Project.find({
    $or: [{ createdBy: null }, { createdBy: { $exists: false } }],
  });
  for (const proj of projectsWithoutCreator) {
    proj.createdBy = proj.owner;
    await proj.save();
  }

  const [p1, p2, p3] = projects;

  // Every assignee below is guaranteed to be a member of its project.
  // Two non-completed tasks are intentionally set 3 and 5 days in the past (overdue);
  // all other tasks are due 2 to 14 days in the future relative to the run date.
  const tasksSpec = [
    // Project 1: Client Portal Redesign (owner m1, members u1, u2, u3)
    {
      title: 'Design responsive sidebar navigation',
      description: 'Implement collapsible mobile drawer and desktop fixed sidebar.',
      project: p1._id,
      assignee: u1._id,
      createdBy: m1._id,
      status: 'completed',
      priority: 'medium',
      dueDate: daysFromNow(2),
    },
    {
      title: 'Build login and registration validation',
      description: 'Add inline validation feedback and password strength indicators.',
      project: p1._id,
      assignee: u2._id,
      createdBy: m1._id,
      status: 'in-progress',
      priority: 'high',
      dueDate: daysFromNow(-5), // overdue (5 days ago)
    },
    {
      title: 'Create reusable modal and dialog components',
      description: 'Standardize confirm dialogs for delete and role change actions.',
      project: p1._id,
      assignee: u3._id,
      createdBy: m1._id,
      status: 'todo',
      priority: 'medium',
      dueDate: daysFromNow(5),
    },
    {
      title: 'Audit WCAG color contrast across badges',
      description: 'Check status and priority pill contrast in light backgrounds.',
      project: p1._id,
      assignee: u1._id,
      createdBy: m1._id,
      status: 'todo',
      priority: 'low',
      dueDate: daysFromNow(10),
    },

    // Project 2: Mobile Sync API (owner m1, members u2, u4)
    {
      title: 'Add MongoDB indexes for sync queries',
      description: 'Verify project, assignee, and status indexes with explain plans.',
      project: p2._id,
      assignee: u2._id,
      createdBy: m1._id,
      status: 'completed',
      priority: 'high',
      dueDate: daysFromNow(4),
    },
    {
      title: 'Implement incremental delta endpoint',
      description: 'Return tasks updated after a client-provided timestamp.',
      project: p2._id,
      assignee: u4._id,
      createdBy: m1._id,
      status: 'in-progress',
      priority: 'high',
      dueDate: daysFromNow(3),
    },
    {
      title: 'Write API contract tests for pagination',
      description: 'Cover limit caps, invalid page values, and empty result sets.',
      project: p2._id,
      assignee: u2._id,
      createdBy: m1._id,
      status: 'todo',
      priority: 'medium',
      dueDate: daysFromNow(-3), // overdue (3 days ago)
    },
    {
      title: 'Document rate-limiting headers',
      description: 'Update API docs with standard 429 retry metadata examples.',
      project: p2._id,
      assignee: u4._id,
      createdBy: m1._id,
      status: 'todo',
      priority: 'low',
      dueDate: daysFromNow(14),
    },

    // Project 3: Analytics Reporting Hub (owner m2, members u1, u3, u4)
    {
      title: 'Define dashboard KPI aggregation pipeline',
      description: 'Compute open, in-progress, completed, and overdue counts in Mongo.',
      project: p3._id,
      assignee: u3._id,
      createdBy: m2._id,
      status: 'completed',
      priority: 'high',
      dueDate: daysFromNow(6),
    },
    {
      title: 'Prototype overdue task breakdown card',
      description: 'Display overdue counts grouped by priority level.',
      project: p3._id,
      assignee: u1._id,
      createdBy: m2._id,
      status: 'in-progress',
      priority: 'medium',
      dueDate: daysFromNow(7),
    },
    {
      title: 'Verify manager-scoped report isolation',
      description: 'Ensure managers cannot query metrics for unowned projects.',
      project: p3._id,
      assignee: u4._id,
      createdBy: m2._id,
      status: 'todo',
      priority: 'high',
      dueDate: daysFromNow(8),
    },
    {
      title: 'Draft CSV export format specification',
      description: 'Confirm column headers and UTC date formatting with stakeholders.',
      project: p3._id,
      assignee: u3._id,
      createdBy: m2._id,
      status: 'todo',
      priority: 'low',
      dueDate: daysFromNow(12),
    },
  ];

  let createdTasks = 0;
  let updatedTasks = 0;
  for (const spec of tasksSpec) {
    const existingTask = await Task.findOne({
      title: spec.title,
      project: spec.project,
    });
    if (!existingTask) {
      await Task.create(spec);
      createdTasks += 1;
    } else {
      existingTask.dueDate = spec.dueDate;
      await existingTask.save();
      updatedTasks += 1;
    }
  }

  console.log(
    `Seed summary: ${managers.length} managers, ${members.length} members, ${projects.length} projects, ${createdTasks} new tasks created, ${updatedTasks} existing tasks updated (total seed spec: ${tasksSpec.length}).`
  );
  console.log(
    `Demo accounts password (managers & members only): ${DEMO_PASSWORD}`
  );
  console.log('  Managers: manager1@taskcollab.demo, manager2@taskcollab.demo');
  console.log(
    '  Members : member1@taskcollab.demo .. member4@taskcollab.demo'
  );
}

async function run() {
  try {
    await connectDB();
    await seedAdmin();
    await seedDemoData();
    console.log('Database seed completed.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
