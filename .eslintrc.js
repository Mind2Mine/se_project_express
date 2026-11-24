module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ["eslint:recommended", "airbnb-base", "prettier"],
  parserOptions: { ecmaVersion: "latest" },
  rules: {
    "no-underscore-dangle": ["error", { allow: ["_id"] }],
    "no-console": ["error", { allow: ["error", "log"] }],
  },
};
