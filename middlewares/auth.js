const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { JWT_SECRET } = require("../utils/config");
const { UNAUTHORIZED } = require("../utils/errors");

const auth = (req, res, next) => {
  const authorization = req.get("Authorization");
  const credentials = authorization && authorization.match(/^Bearer (\S+)$/i);

  if (!credentials) {
    return res.status(UNAUTHORIZED).send({ message: "Authorization required" });
  }

  let payload;

  try {
    payload = jwt.verify(credentials[1], JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (err) {
    return res
      .status(UNAUTHORIZED)
      .send({ message: "Invalid or expired token" });
  }

  if (
    !payload ||
    typeof payload._id !== "string" ||
    !mongoose.isObjectIdOrHexString(payload._id)
  ) {
    return res
      .status(UNAUTHORIZED)
      .send({ message: "Invalid or expired token" });
  }

  req.user = { _id: payload._id };
  return next();
};

module.exports = auth;
