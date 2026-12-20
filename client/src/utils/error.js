/**
 * Extracts a human-readable error message from the backend's
 * standard error envelope: { success: false, error: { code, message, details } }.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const apiMessage = error?.response?.data?.error?.message;
  if (apiMessage && typeof apiMessage === 'string') {
    return apiMessage;
  }

  if (error?.message === 'Network Error') {
    return 'Unable to reach the server. Please check your connection.';
  }

  return error?.message || fallback;
}

/**
 * Converts backend validation details array into a { [field]: message } map
 * for inline form error rendering.
 */
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
}
