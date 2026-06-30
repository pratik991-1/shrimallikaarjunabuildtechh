export function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.message?.startsWith('CORS blocked for origin:')) {
    return res.status(403).json({ message: 'Origin not allowed by CORS policy' });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ message: 'A record with this value already exists' });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ message: 'Record not found' });
  }

  if (['P1000', 'P1001', 'P1002', 'P1008', 'P1017'].includes(err.code)) {
    return res.status(503).json({ message: 'Database is temporarily unavailable' });
  }

  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
  });
}

export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
