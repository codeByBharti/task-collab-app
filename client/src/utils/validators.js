const EMAIL_REGEX = /^\S+@\S+\.\S{2,}$/;

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateEmail(email = '') {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return '';
}

export function getPasswordChecks(password = '') {
  return [
    { id: 'length', label: 'At least 8 characters', met: password.length >= 8 },
    { id: 'upper', label: 'One uppercase letter', met: /[A-Z]/.test(password) },
    { id: 'lower', label: 'One lowercase letter', met: /[a-z]/.test(password) },
    { id: 'number', label: 'One number', met: /\d/.test(password) },
    { id: 'symbol', label: 'One special character', met: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function validatePasswordStrength(password = '') {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password cannot exceed 128 characters.';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Include at least one lowercase letter.';
  if (!/\d/.test(password)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Include at least one special character.';
  return '';
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = (name || '').trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePasswordStrength(password);
  if (passwordError) errors.password = passwordError;

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

/**
 * Validates create/edit project fields.
 * Rejects past due dates unless unchanged while editing an existing project.
 */
export function validateProjectForm(
  { name, description, status, dueDate },
  { originalDueDate = '' } = {}
) {
  const errors = {};
  const trimmedName = (name || '').trim();

  if (!trimmedName) {
    errors.name = 'Project name is required.';
  } else if (trimmedName.length < 2 || trimmedName.length > 120) {
    errors.name = 'Project name must be between 2 and 120 characters.';
  }

  if (description && description.length > 2000) {
    errors.description = 'Description cannot exceed 2000 characters.';
  }

  if (status && !['active', 'on-hold', 'completed'].includes(status)) {
    errors.status = 'Select a valid project status.';
  }

  if (dueDate) {
    const today = getTodayDateString();
    const isUnchanged = originalDueDate && dueDate === originalDueDate;
    if (!isUnchanged && dueDate < today) {
      errors.dueDate = 'Due date cannot be in the past.';
    }
  }

  return errors;
}

/**
 * Validates create/edit task fields.
 * Rejects past due dates unless unchanged while editing an existing task.
 */
export function validateTaskForm(
  { title, description, project, status, priority, dueDate },
  { originalDueDate = '' } = {}
) {
  const errors = {};
  const trimmedTitle = (title || '').trim();

  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length < 2 || trimmedTitle.length > 150) {
    errors.title = 'Task title must be between 2 and 150 characters.';
  }

  if (description && description.length > 3000) {
    errors.description = 'Description cannot exceed 3000 characters.';
  }

  if (!project) {
    errors.project = 'Please select a project.';
  }

  if (status && !['todo', 'in-progress', 'completed'].includes(status)) {
    errors.status = 'Select a valid status.';
  }

  if (priority && !['low', 'medium', 'high'].includes(priority)) {
    errors.priority = 'Select a valid priority.';
  }

  if (dueDate) {
    const today = getTodayDateString();
    const isUnchanged = originalDueDate && dueDate === originalDueDate;
    if (!isUnchanged && dueDate < today) {
      errors.dueDate = 'Due date cannot be in the past.';
    }
  }

  return errors;
}
