# WTWR (What to Wear?) Back End

Sprint 13 Express and MongoDB REST API for WTWR accounts, profiles, clothing
items, and likes. Sign-up validates email addresses and stores bcrypt password
hashes. Sign-in returns a JWT valid for seven days. Item mutations and profile
endpoints require a bearer token.

## Run locally

Start MongoDB at `mongodb://127.0.0.1:27017/wtwr_db`, then run:

```sh
npm ci
npm start
```

The server defaults to port 3001. Set `PORT` to override it or run `npm run dev`
for automatic restarts. CORS allows `http://localhost:3000` and
`http://127.0.0.1:3000`.

Set `JWT_SECRET` in the environment to a persistent, randomly generated secret
if tokens need to survive restarts or be shared across server processes. When
the variable is unset, the server generates a temporary secret at startup.

## API endpoints

| Method | Endpoint           | Auth   | Request or action                                  |
| ------ | ------------------ | ------ | -------------------------------------------------- |
| POST   | `/signup`          | Public | Send `name`, `avatar`, `email`, and `password`     |
| POST   | `/signin`          | Public | Send `email` and `password` to receive `{ token }` |
| GET    | `/items`           | Public | List clothing items                                |
| GET    | `/users/me`        | Bearer | Get the signed-in user's profile                   |
| PATCH  | `/users/me`        | Bearer | Update `name`, `avatar`, or both                   |
| POST   | `/items`           | Bearer | Send `name`, `weather`, and `imageUrl`             |
| DELETE | `/items/:id`       | Bearer | Delete an item you own                             |
| PUT    | `/items/:id/likes` | Bearer | Add your like                                      |
| DELETE | `/items/:id/likes` | Bearer | Remove your like                                   |

Use `Authorization: Bearer <token>` for protected endpoints. Creation returns
HTTP 201. Other successes return HTTP 200. Errors contain a `message` with
HTTP 400 for invalid input, 401 for failed authentication, 403 for attempting to
delete another user's item, 404 for missing resources, 409 for duplicate email,
or 500 for unexpected errors.

Sprint 12 records without an email or password remain in MongoDB. Use
`/signup` to create a sign-in account. Items created in Sprint 12 retain their
original owner IDs, so a newly registered account cannot delete those items.

## Testing

```sh
npm run lint
npm test
```

The existing local API integration tests target Sprint 12 routes and require
MongoDB. Use the Sprint 13 Postman checks for the authenticated API. The GitHub
Actions workflow reads `sprint.txt` and runs the Sprint 13 checks on pushes to
`main`.

## Project 13 Pitch Video

[Watch CatherineMasters-ProjectPitch-se_project_express-Project13 on Loom](https://www.loom.com/share/4c42b34fb1cd4873ad97df9a3089e902)

The video covers Project 13's backend implementation, including user
authentication, authorization, password security, JWT tokens, and protected
routes.
