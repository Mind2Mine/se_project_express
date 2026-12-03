const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { JWT_SECRET } = require("../utils/config");
const { BAD_REQUEST, UNAUTHORIZED, CONFLICT } = require("../utils/errors");

const createUser = (req, res, next) => {
  const { name, avatar, email, password } = req.body;

  if (
    typeof password !== "string" ||
    password.length === 0 ||
    bcrypt.truncates(password)
  ) {
    return res.status(BAD_REQUEST).send({
      message: "Password must be a non-empty string of at most 72 bytes",
    });
  }

  return User.init()
    .then(() => bcrypt.hash(password, 10))
    .then((hash) =>
      User.create({
        name,
        avatar,
        email,
        password: hash,
      })
    )
    .then((user) => {
      res.status(201).send({
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        email: user.email,
      });
    })
    .catch((err) => {
      if (err.code === 11000) {
        return res.status(CONFLICT).send({ message: "Email already in use" });
      }

      return next(err);
    });
};

const login = (req, res, next) => {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(BAD_REQUEST).send({
      message: "Email and password are required",
    });
  }

  return User.findUserByCredentials(email, password)
    .then((user) => {
      const token = jwt.sign({ _id: user._id }, JWT_SECRET, {
        expiresIn: "7d",
      });

      res.send({ token });
    })
    .catch((err) => {
      if (err.status === UNAUTHORIZED) {
        return res.status(UNAUTHORIZED).send({ message: err.message });
      }

      return next(err);
    });
};

const getCurrentUser = (req, res, next) => {
  User.findById(req.user._id)
    .orFail()
    .then((user) => {
      res.send(user);
    })
    .catch(next);
};

const updateCurrentUser = (req, res, next) => {
  const { name, avatar } = req.body;

  if (name === undefined && avatar === undefined) {
    return res
      .status(BAD_REQUEST)
      .send({ message: "Name or avatar is required" });
  }

  return User.findByIdAndUpdate(
    req.user._id,
    { name, avatar },
    { new: true, runValidators: true }
  )
    .orFail()
    .then((user) => {
      res.send(user);
    })
    .catch(next);
};

module.exports = { createUser, login, getCurrentUser, updateCurrentUser };
