const { test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/user");
const ClothingItem = require("../models/clothingItem");
const { handleError } = require("../utils/errors");

test("Sprint 12 API integration checks against local MongoDB", async (t) => {
  await mongoose.connect("mongodb://127.0.0.1:27017/wtwr_db");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => {
    server.once("listening", resolve);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const userIds = [];
  const itemIds = [];
  t.after(async () => {
    await ClothingItem.deleteMany({ _id: { $in: itemIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    await new Promise((resolve) => {
      server.close(resolve);
    });
    await mongoose.disconnect();
  });
  const request = async (path, method = "GET", body = undefined) => {
    const options = {
      method,
      headers: { "Content-Type": "application/json" },
    };

    if (body !== undefined) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${base}${path}`, options);
    assert.match(response.headers.get("content-type"), /application\/json/);
    const responseBody = await response.json();

    return {
      status: response.status,
      body: responseBody,
    };
  };
  const expectError = async (
    path,
    method,
    body,
    status,
    message = undefined
  ) => {
    const result = await request(path, method, body);
    assert.equal(result.status, status);
    assert.deepEqual(Object.keys(result.body), ["message"]);
    assert.equal(typeof result.body.message, "string");

    if (message !== undefined) {
      assert.equal(result.body.message, message);
    }
  };
  const user = {
    name: "API Test User",
    avatar: "https://example.com/avatar.png",
  };
  const item = {
    name: "Test coat",
    weather: "cold",
    imageUrl: "https://example.com/coat.png",
  };
  let createdUser;
  let createdItem;

  function isCreatedUser(entry) {
    return entry._id === createdUser._id;
  }

  function isCreatedItem(entry) {
    return entry._id === createdItem._id;
  }

  await t.test("create, list, and retrieve users", async () => {
    const result = await request("/users", "POST", user);
    assert.equal(result.status, 201);
    createdUser = result.body;
    userIds.push(createdUser._id);
    const list = await request("/users");
    assert.equal(list.status, 200);
    assert.ok(list.body.some(isCreatedUser));
    assert.deepEqual(
      (await request(`/users/${createdUser._id}`)).body,
      createdUser
    );
  });
  await t.test(
    "invalid user fields and invalid or missing user IDs",
    async () => {
      const invalid = [
        {},
        { ...user, name: "A" },
        { ...user, name: "a".repeat(31) },
        { ...user, avatar: "invalid" },
      ];
      await Promise.all(
        invalid.map(async (body) => {
          await expectError("/users", "POST", body, 400, "Invalid data");
        })
      );
      await expectError("/users/invalid", "GET", undefined, 400);
      await expectError(
        `/users/${new mongoose.Types.ObjectId()}`,
        "GET",
        undefined,
        404
      );
      const result = await request("/users", "POST", {
        ...user,
        avatar: "invalid",
      });
      assert.deepEqual(result.body, { message: "Invalid data" });
    }
  );
  await t.test(
    "create items with temporary owner and schema defaults",
    async () => {
      const result = await request("/items", "POST", {
        ...item,
        owner: createdUser._id,
        likes: [createdUser._id],
      });
      assert.equal(result.status, 201);
      createdItem = result.body;
      itemIds.push(createdItem._id);
      assert.deepEqual(createdItem.likes, []);
      assert.ok(!Number.isNaN(Date.parse(createdItem.createdAt)));
      await User.findById(createdItem.owner).then((owner) => {
        assert.ok(owner);
      });
      assert.notEqual(createdItem.owner, createdUser._id);
      const list = await request("/items");
      assert.equal(list.status, 200);
      assert.ok(list.body.some(isCreatedItem));
    }
  );
  await t.test("invalid item fields return 400", async () => {
    const invalid = [
      {},
      { ...item, name: "A" },
      { ...item, name: "a".repeat(31) },
      { ...item, weather: "rainy" },
      { ...item, imageUrl: "invalid" },
      { name: "Coat", weather: "cold" },
    ];
    await Promise.all(
      invalid.map(async (body) => {
        await expectError("/items", "POST", body, 400, "Invalid data");
      })
    );
  });
  await t.test(
    "like is idempotent and unlike returns the updated document",
    async () => {
      const path = `/items/${createdItem._id}/likes`;
      const liked = await request(path, "PUT");
      assert.equal(liked.status, 200);
      assert.deepEqual(liked.body.likes, [createdItem.owner]);
      assert.deepEqual((await request(path, "PUT")).body.likes, [
        createdItem.owner,
      ]);
      const unliked = await request(path, "DELETE");
      assert.equal(unliked.status, 200);
      assert.deepEqual(unliked.body.likes, []);
      assert.deepEqual((await request(path, "DELETE")).body.likes, []);
    }
  );
  await t.test(
    "delete and like operations reject invalid and nonexistent IDs",
    async () => {
      const cases = [
        ["DELETE", ""],
        ["PUT", "/likes"],
        ["DELETE", "/likes"],
      ];
      await Promise.all(
        cases.map(async ([method, suffix]) => {
          await expectError(`/items/invalid${suffix}`, method, undefined, 400);
          await expectError(
            `/items/${new mongoose.Types.ObjectId()}${suffix}`,
            method,
            undefined,
            404
          );
        })
      );
    }
  );
  await t.test("delete returns the item, then returns 404", async () => {
    const path = `/items/${createdItem._id}`;
    const deleted = await request(path, "DELETE");
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body._id, createdItem._id);
    await expectError(path, "DELETE", undefined, 404);
  });
  await t.test(
    "unknown routes and malformed JSON return JSON errors",
    async () => {
      const unknown = await request("/not-a-route");
      assert.equal(unknown.status, 404);
      assert.deepEqual(unknown.body, {
        message: "Requested resource not found",
      });
      const malformed = await fetch(`${base}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      });
      assert.equal(malformed.status, 400);
      const errorBody = await malformed.json();
      assert.deepEqual(Object.keys(errorBody), ["message"]);
      assert.equal(typeof errorBody.message, "string");
    }
  );
  await t.test(
    "server responds successfully after invalid requests",
    async () => {
      const users = await request("/users");
      const items = await request("/items");

      assert.equal(users.status, 200);
      assert.equal(items.status, 200);
      assert.ok(Array.isArray(users.body));
      assert.ok(Array.isArray(items.body));
      assert.equal(server.listening, true);
    }
  );
  await t.test(
    "unexpected database errors return HTTP 500 JSON",
    async (context) => {
      const failFind = () => {
        const error = new Error("Simulated database query failure");
        return Promise.reject(error);
      };

      context.mock.method(User, "find", failFind);

      const result = await request("/users");

      assert.equal(result.status, 500);
      assert.deepEqual(result.body, {
        message: "An error has occurred on the server.",
      });

      context.mock.restoreAll();

      const recovered = await request("/users");

      assert.equal(recovered.status, 200);
      assert.equal(server.listening, true);
    }
  );
  await t.test("unexpected errors use the exact generic 500 response", () => {
    const response = {
      status(code) {
        assert.equal(code, 500);
        return this;
      },
      send(body) {
        assert.deepEqual(body, {
          message: "An error has occurred on the server.",
        });
      },
    };
    handleError(
      new Error("Synthetic failure for error-handler verification"),
      {},
      response,
      () => {}
    );
  });
});
