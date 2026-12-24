function extractDetail(err) {
  if (!err) return 'Internal Server Error';
  if (typeof err === 'string') return err;
  if (typeof err.message === 'string') return err.message;
  if (err.originalError && typeof err.originalError.message === 'string') {
    return err.originalError.message;
  }
  if (typeof err.detail === 'string') return err.detail;
  if (typeof err.error === 'string') return err.error;
  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown error (non-serializable)';
  }
}

function errorHandler(err, req, res, next) {
  console.error('[error] name:', err && err.name);
  console.error('[error] message:', err && err.message);
  console.error('[error] code:', err && err.code);
  console.error('[error] number:', err && err.number);
  console.error('[error] sqlstate:', err && err.sqlstate);
  console.error('[error] originalError:', err && err.originalError);
  console.error('[error] full:', err);

  if (res.headersSent) return next(err);

  const status = (err && err.status) || 500;
  res.status(status).json({ detail: extractDetail(err) });
}

function notFound(req, res) {
  res.status(404).json({ detail: 'Not found' });
}

module.exports = { errorHandler, notFound };