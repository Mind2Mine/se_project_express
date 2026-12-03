const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcryptjs");
const { UNAUTHORIZED } = require("../utils/errors");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    minlength: 2,
    maxlength: 30,
  },
  avatar: {
    type: String,
    required: true,
    validate: {
      validator(value) {
        return validator.isURL(value);
      },
      message: "You must enter a valid URL",
    },
  },
  email: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
    validate: {
      validator(value) {
        return validator.isEmail(value);
      },
      message: "You must enter a valid email address",
    },
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
});

userSchema.statics.findUserByCredentials = function findUserByCredentials(
  email,
  password
) {
  const credentialsError = new Error("Incorrect email or password");
  credentialsError.status = UNAUTHORIZED;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    bcrypt.truncates(password)
  ) {
    return Promise.reject(credentialsError);
  }

  return this.findOne({ email })
    .select("+password")
    .then((user) => {
      if (!user || !user.password) {
        throw credentialsError;
      }

      return bcrypt.compare(password, user.password).then((matched) => {
        if (!matched) {
          throw credentialsError;
        }

        return user;
      });
    });
};

module.exports = mongoose.model("user", userSchema);
