const ClothingItem = require("../models/clothingItem");
const {
  BAD_REQUEST,
  FORBIDDEN,
  NOT_FOUND,
  INTERNAL_SERVER_ERROR,
} = require("../utils/errors");

const getItems = (req, res) => {
  ClothingItem.find({})
    .then((items) => {
      res.send(items);
    })
    .catch((err) => {
      console.error(err);

      res.status(INTERNAL_SERVER_ERROR).send({
        message: "An error has occurred on the server.",
      });
    });
};

const createItem = (req, res) => {
  const { name, weather, imageUrl } = req.body;
  const owner = req.user._id;

  ClothingItem.create({ name, weather, imageUrl, owner })
    .then((item) => {
      res.status(201).send(item);
    })
    .catch((err) => {
      console.error(err);

      if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(BAD_REQUEST).send({
          message: "Invalid data",
        });
      }

      return res.status(INTERNAL_SERVER_ERROR).send({
        message: "An error has occurred on the server.",
      });
    });
};

const deleteItem = (req, res) => {
  const { id } = req.params;

  ClothingItem.findById(id)
    .orFail()
    .then((item) => {
      if (!item.owner.equals(req.user._id)) {
        return res.status(FORBIDDEN).send({
          message: "You can only delete your own clothing items",
        });
      }

      return ClothingItem.findOneAndDelete({
        _id: id,
        owner: req.user._id,
      })
        .orFail()
        .then((deletedItem) => {
          res.status(200).send(deletedItem);
        });
    })
    .catch((err) => {
      console.error(err);

      if (err.name === "CastError") {
        res.status(BAD_REQUEST).send({
          message: "Invalid clothing item ID",
        });
      } else if (err.name === "DocumentNotFoundError") {
        res.status(NOT_FOUND).send({
          message: "Clothing item not found",
        });
      } else {
        res.status(INTERNAL_SERVER_ERROR).send({
          message: "An error has occurred on the server.",
        });
      }
    });
};

const likeItem = (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  ClothingItem.findByIdAndUpdate(
    id,
    { $addToSet: { likes: userId } },
    { new: true }
  )
    .orFail()
    .then((item) => {
      res.status(200).send(item);
    })
    .catch((err) => {
      console.error(err);

      if (err.name === "CastError") {
        res.status(BAD_REQUEST).send({
          message: "Invalid clothing item ID",
        });
      } else if (err.name === "DocumentNotFoundError") {
        res.status(NOT_FOUND).send({
          message: "Clothing item not found",
        });
      } else {
        res.status(INTERNAL_SERVER_ERROR).send({
          message: "An error has occurred on the server.",
        });
      }
    });
};

const unlikeItem = (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  ClothingItem.findByIdAndUpdate(
    id,
    { $pull: { likes: userId } },
    { new: true }
  )
    .orFail()
    .then((item) => {
      res.status(200).send(item);
    })
    .catch((err) => {
      console.error(err);

      if (err.name === "CastError") {
        res.status(BAD_REQUEST).send({
          message: "Invalid clothing item ID",
        });
      } else if (err.name === "DocumentNotFoundError") {
        res.status(NOT_FOUND).send({
          message: "Clothing item not found",
        });
      } else {
        res.status(INTERNAL_SERVER_ERROR).send({
          message: "An error has occurred on the server.",
        });
      }
    });
};

module.exports = { getItems, createItem, deleteItem, likeItem, unlikeItem };
