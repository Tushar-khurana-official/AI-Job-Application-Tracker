// Central error handler. Any controller can call next(err) and it lands here,
// keeping the JSON error shape consistent across the whole API.
function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.status) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err.code === 'P2002') {
    // Prisma unique constraint violation
    return res.status(409).json({ error: 'Duplicate record', field: err.meta?.target });
  }

  if (err.code === 'P2025') {
    // Prisma "record not found"
    return res.status(404).json({ error: 'Record not found' });
  }

  return res.status(500).json({ error: 'Internal server error' });
}

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

module.exports = { errorHandler, HttpError };
