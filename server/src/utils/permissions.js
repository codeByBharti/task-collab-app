/**
 * Extracts a string ID from either an ObjectId, string, or populated document.
 */
function extractId(entity) {
  if (!entity) return null;
  if (typeof entity === 'string') return entity;
  if (entity._id) return entity._id.toString();
  return entity.toString();
}

function isAdmin(user) {
  return Boolean(user && user.role === 'admin');
}

function isProjectOwner(project, user) {
  if (!project || !user) return false;
  return extractId(project.owner) === extractId(user);
}

function isProjectMember(project, user) {
  if (!project || !user || !Array.isArray(project.members)) return false;
  const userId = extractId(user);
  return project.members.some((member) => extractId(member) === userId);
}

function canManageProject(project, user) {
  return isAdmin(user) || isProjectOwner(project, user);
}

function canViewProject(project, user) {
  return isAdmin(user) || isProjectOwner(project, user) || isProjectMember(project, user);
}

module.exports = {
  extractId,
  isAdmin,
  isProjectOwner,
  isProjectMember,
  canManageProject,
  canViewProject,
};
