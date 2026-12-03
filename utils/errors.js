const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;
const INTERNAL_SERVER_ERROR = 500;

const handleError = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
  } else if (err instanceof SyntaxError && err.status === BAD_REQUEST) {
    res.status(BAD_REQUEST).send({
      message: "Invalid JSON request body",
    });
  } else if (
    err.status === BAD_REQUEST ||
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {
    res.status(BAD_REQUEST).send({
      message: "Invalid data",
    });
  } else if (err.name === "DocumentNotFoundError") {
    res.status(NOT_FOUND).send({
      message: "Requested resource not found",
    });
  } else {
    console.error(err.name);
    res.status(INTERNAL_SERVER_ERROR).send({
      message: "An error has occurred on the server.",
    });
  }
};

module.exports = {
  BAD_REQUEST,
  UNAUTHORIZED,
  FORBIDDEN,
  NOT_FOUND,
  CONFLICT,
  INTERNAL_SERVER_ERROR,
  handleError,
};
