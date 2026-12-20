/**
 * Wraps an async Express handler so rejected promises
 * are forwarded cleanly to the central error middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
