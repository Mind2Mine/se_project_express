const { test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");

test("CORS allows both local frontend origins", async (t) => {
  const server = app.listen(0, "127.0.0.1");

  await new Promise((resolve) => {
    server.once("listening", resolve);
  });

  t.after(async () => {
    await new Promise((resolve) => {
      server.close(resolve);
    });
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const origins = ["http://localhost:3000", "http://127.0.0.1:3000"];

  await Promise.all(
    origins.map(async (origin) => {
      const response = await fetch(`${baseUrl}/not-a-route`, {
        headers: { Origin: origin },
      });

      assert.equal(response.status, 404);
      assert.equal(response.headers.get("access-control-allow-origin"), origin);
      assert.deepEqual(await response.json(), {
        message: "Requested resource not found",
      });

      const preflight = await fetch(`${baseUrl}/items`, {
        method: "OPTIONS",
        headers: {
          Origin: origin,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "content-type",
        },
      });

      assert.equal(preflight.status, 204);
      assert.equal(
        preflight.headers.get("access-control-allow-origin"),
        origin
      );
      assert.match(
        preflight.headers.get("access-control-allow-methods"),
        /POST/
      );
      assert.match(
        preflight.headers.get("access-control-allow-headers"),
        /content-type/
      );
    })
  );

  const otherOrigin = await fetch(`${baseUrl}/not-a-route`, {
    headers: { Origin: "http://untrusted.example" },
  });

  assert.equal(otherOrigin.headers.get("access-control-allow-origin"), null);
});
