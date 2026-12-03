const { randomBytes } = require("crypto");

const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString("hex");

module.exports = { JWT_SECRET };
