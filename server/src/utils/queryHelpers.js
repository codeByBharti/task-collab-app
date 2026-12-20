/**
 * Escapes special regex characters in user-supplied search strings
 * to prevent malformed queries and ReDoS attacks.
 */
function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parses ?page and ?limit query params into safe positive integers.
 */
function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/**
 * Parses ?sort query param against a strict allowlist of fields.
 * Supports "-createdAt", "name", "dueDate:asc", or "dueDate:desc".
 */
function parseSort(sortParam, allowedFields = [], defaultSort = { createdAt: -1 }) {
  if (!sortParam || typeof sortParam !== 'string') {
    return defaultSort;
  }

  const trimmed = sortParam.trim();
  if (!trimmed) {
    return defaultSort;
  }

  let field = trimmed;
  let direction = 1;

  if (trimmed.startsWith('-')) {
    field = trimmed.slice(1);
    direction = -1;
  } else if (trimmed.includes(':')) {
    const [rawField, rawDir] = trimmed.split(':');
    field = rawField.trim();
    direction = rawDir.trim().toLowerCase() === 'desc' ? -1 : 1;
  }

  if (!allowedFields.includes(field)) {
    return defaultSort;
  }

  return { [field]: direction };
}

/**
 * Builds consistent pagination metadata for list responses.
 */
function buildPaginationMeta(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = {
  escapeRegex,
  parsePagination,
  parseSort,
  buildPaginationMeta,
};
