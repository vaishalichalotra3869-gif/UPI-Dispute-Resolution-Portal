
const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error(err.stack || err.message);
  }

  const message =
    statusCode >= 500
      ? "Internal server error"
      : err.message || "Something went wrong";

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorMiddleware;
