const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const usersRouter = require("./routes/users");
const itemsRouter = require("./routes/clothingItems");
const { NOT_FOUND, handleError } = require("./utils/errors");

const { PORT = 3001 } = process.env;
const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
  })
);
app.use(express.json());
app.use((req, res, next) => {
  req.user = { _id: "6b05f8afb1e7711d9e1ecd66" };
  next();
});
app.use("/users", usersRouter);
app.use("/items", itemsRouter);
app.use((req, res) => {
  res.status(NOT_FOUND).send({ message: "Requested resource not found" });
});
app.use(handleError);

if (require.main === module) {
  mongoose
    .connect("mongodb://127.0.0.1:27017/wtwr_db")
    .then(() => {
      console.log("Connected to wtwr_db");
      app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}

module.exports = app;
