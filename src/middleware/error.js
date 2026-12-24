function errorHandler(err, req, res, next) {
  console.error('[error]', err);
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  res.status(status).json({ detail: err.message || 'Internal Server Error' });
}

function notFound(req, res) {
  res.status(404).json({ detail: 'Not found' });
}

module.exports = { errorHandler, notFound };