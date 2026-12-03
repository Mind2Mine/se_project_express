const router = require("express").Router();
const usersRouter = require("./users");
const clothingItemsRouter = require("./clothingItems");
const { createUser, login } = require("../controllers/users");

router.post("/signup", createUser);
router.post("/signin", login);
router.use("/users", usersRouter);
router.use("/items", clothingItemsRouter);

module.exports = router;
