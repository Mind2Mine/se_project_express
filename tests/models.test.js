const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/user");
const ClothingItem = require("../models/clothingItem");
const itemsRouter = require("../routes/clothingItems");

test("exported model names and ObjectId references match the checklist", () => {
  assert.equal(User.modelName, "user");
  assert.equal(ClothingItem.modelName, "clothingItem");
  assert.equal(ClothingItem.schema.path("owner").instance, "ObjectId");
  assert.equal(ClothingItem.schema.path("owner").options.ref, "user");
  assert.equal(ClothingItem.schema.path("owner").isRequired, true);
  assert.equal(ClothingItem.schema.path("likes").instance, "Array");
  assert.equal(ClothingItem.schema.path("likes").caster.instance, "ObjectId");
  assert.equal(ClothingItem.schema.path("likes").caster.options.ref, "user");
  assert.equal(ClothingItem.schema.path("createdAt").instance, "Date");
  assert.equal(ClothingItem.schema.path("createdAt").defaultValue, Date.now);
});

test("item mutation routes use the exact id parameter", () => {
  const paths = itemsRouter.stack.map((layer) => {
    const { path } = layer.route;
    return path;
  });

  assert.deepEqual(paths, ["/", "/", "/:id", "/:id/likes", "/:id/likes"]);
});

test("required fields, lengths, weather enum, and defaults", () => {
  const emptyUser = new User();
  const emptyItem = new ClothingItem();
  const userError = emptyUser.validateSync();
  const itemError = emptyItem.validateSync();

  assert.deepEqual(Object.keys(userError.errors).sort(), ["avatar", "name"]);
  assert.deepEqual(Object.keys(itemError.errors).sort(), [
    "imageUrl",
    "name",
    "owner",
    "weather",
  ]);
  assert.deepEqual(emptyItem.likes.toObject(), []);
  assert.ok(emptyItem.createdAt instanceof Date);

  [1, 2, 30, 31].forEach((length) => {
    const user = new User({
      name: "a".repeat(length),
      avatar: "https://example.com/avatar.png",
    });
    const item = new ClothingItem({
      name: "a".repeat(length),
      weather: "hot",
      imageUrl: "https://example.com/item.png",
      owner: new mongoose.Types.ObjectId(),
    });

    if (length === 1 || length === 31) {
      assert.ok(user.validateSync().errors.name);
      assert.ok(item.validateSync().errors.name);
    } else {
      assert.equal(user.validateSync(), undefined);
      assert.equal(item.validateSync(), undefined);
    }
  });

  ["hot", "warm", "cold", "rainy"].forEach((weather) => {
    const item = new ClothingItem({
      name: "Jacket",
      weather,
      imageUrl: "https://example.com/item.png",
      owner: new mongoose.Types.ObjectId(),
    });

    if (weather === "rainy") {
      assert.ok(item.validateSync().errors.weather);
    } else {
      assert.equal(item.validateSync(), undefined);
    }
  });
});

test("both URL fields accept representative valid URLs and reject invalid ones", () => {
  // Additional cases supplement the official checklist examples below.
  const cases = [
    { value: "https://example.com/image.png", valid: true },
    { value: "http://example.com/image.png", valid: true },
    {
      value: "https://www.example.com:8080/image.png?size=2#preview",
      valid: true,
    },
    { value: "http://127.0.0.1/image.png", valid: true },
    { value: "www.example.com/image.png", valid: true },
    { value: "not-a-url", valid: false },
    { value: "https://", valid: false },
    { value: "https://example.com/image with spaces.png", valid: false },
    { value: "example", valid: false },
  ];

  cases.forEach((url) => {
    const user = new User({ name: "Test User", avatar: url.value });
    const item = new ClothingItem({
      name: "Jacket",
      weather: "cold",
      imageUrl: url.value,
      owner: new mongoose.Types.ObjectId(),
    });

    if (url.valid) {
      assert.equal(user.validateSync(), undefined, url.value);
      assert.equal(item.validateSync(), undefined, url.value);
    } else {
      assert.equal(
        user.validateSync().errors.avatar.message,
        "You must enter a valid URL"
      );
      assert.equal(
        item.validateSync().errors.imageUrl.message,
        "You must enter a valid URL"
      );
    }
  });
});

const officialUrlExamples = [
  { value: "http://example.com/", valid: true },
  { value: "https://www.example.com/", valid: true },
  { value: "http://1-example.com", valid: true },
  { value: "http://example.com/go/even/deeper/", valid: true },
  { value: "http://example-example-example.com", valid: true },
  { value: "https://thisisnotvalidurl", valid: false },
  { value: "https://x~>!", valid: false },
];

officialUrlExamples.forEach((example) => {
  test(`official URL example for avatar and imageUrl: ${example.value}`, () => {
    const user = new User({
      name: "Test User",
      avatar: example.value,
    });
    const item = new ClothingItem({
      name: "Jacket",
      weather: "cold",
      imageUrl: example.value,
      owner: new mongoose.Types.ObjectId(),
    });
    const userError = user.validateSync();
    const itemError = item.validateSync();

    if (example.valid) {
      assert.equal(userError, undefined);
      assert.equal(itemError, undefined);
    } else {
      assert.deepEqual(Object.keys(userError.errors), ["avatar"]);
      assert.deepEqual(Object.keys(itemError.errors), ["imageUrl"]);
      assert.equal(
        userError.errors.avatar.message,
        "You must enter a valid URL"
      );
      assert.equal(
        itemError.errors.imageUrl.message,
        "You must enter a valid URL"
      );
    }
  });
});
