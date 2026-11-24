# WTWR (What to Wear?): Back End

Sprint 12 REST API for managing WTWR users, clothing items, and likes. Users and
clothing items are stored in the local MongoDB database `wtwr_db`.

## Functionality

- Create users and retrieve all users or a user by ID.
- Create, retrieve, and delete clothing items.
- Like and unlike clothing items; duplicate likes are prevented.
- Validate names, weather categories, URLs, and MongoDB IDs.
- Return JSON documents and arrays for successful requests and a `message` field
  for errors, with HTTP 400, 404, or 500 as appropriate.
- Use temporary user middleware, as required for Sprint 12. Passwords and token
  authentication are not implemented in this sprint.

## Technologies and techniques

Node.js, Express 4, MongoDB, Mongoose 8, validator, and CORS. Routes, controllers,
models, and utilities have separate responsibilities. Mongoose operations use
`.then()` and `.catch()`, `orFail()` detects missing documents, `$addToSet` prevents
duplicate likes, and `$pull` removes likes. Schemas use ObjectId references,
required fields, length constraints, enum values, URL validators, and defaults.
ESLint 8 uses Airbnb Base and Prettier; nodemon supports development restarts.

## Running the project

MongoDB must already be running at `mongodb://127.0.0.1:27017/wtwr_db`.

```sh
npm ci
npm start
```

`npm run start` launches the server on port 3001 by default. Set `PORT` to override
it. `npm run dev` launches the server with automatic restarts.

The existing local frontend may use `http://localhost:3000` or
`http://127.0.0.1:3000`; the retained CORS configuration allows both origins.
Only one backend can listen on port 3001 at a time.

## API endpoints

| Method | Endpoint | Functionality |
| --- | --- | --- |
| GET | `/users` | Get all users |
| GET | `/users/:userId` | Get a user by ID |
| POST | `/users` | Create a user with `name` and `avatar` |
| GET | `/items` | Get all clothing items |
| POST | `/items` | Create from `name`, `weather`, and `imageUrl` |
| DELETE | `/items/:id` | Delete an item |
| PUT | `/items/:id/likes` | Add the temporary user's like |
| DELETE | `/items/:id/likes` | Remove the temporary user's like |

Success responses return JSON with HTTP 200, or HTTP 201 for creation. Errors
contain only `message`: HTTP 400 for invalid input, 404 for missing resources,
and 500 for unexpected failures. Unknown routes return
`{"message":"Requested resource not found"}`. Unexpected failures return
`{"message":"An error has occurred on the server."}`.

The exported Mongoose models are named `user` and `clothingItem`. Item ownership
and likes use `req.user._id`; the middleware ID in `app.js` belongs to a real user
in the current local database. If using a new database, create a user through
`POST /users` and update that ID before creating items or running local tests.

## Testing

```sh
npm run lint
npm test
```

The integration tests need local MongoDB. They create and clean up only their own
fixtures and preserve existing records. Tests cover API operations, required error
responses, model constraints, the seven official URL examples for both URL fields,
likes, and the retained local CORS behavior.

[Official Sprint 12 Postman collection](https://www.postman.com/tripleten-tests-team/tripleten-se-projects-tests/collection/hn20atu/sprint-12-tests)

The official GitHub Actions workflow and `.editorconfig` are preserved from the
TripleTen starter repository. `sprint.txt` contains `12`, as required. The workflow
runs official checks on pushes to `main`. No deployment is required for this sprint.
