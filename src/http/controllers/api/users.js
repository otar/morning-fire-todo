// The API controllers of the users (D-45, D-47). A controller validates the body and the query
// string with an inline zod schema (D-30). Then it makes a message and dispatches the message
// (D-21). A controller catches no error. The option catch of the API router gives the status of
// each error (D-43).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import ChangeUserEmail from '#/commands/ChangeUserEmail.js';
import RegisterUser from '#/commands/RegisterUser.js';
import GetUser from '#/queries/GetUser.js';
import ListUsers from '#/queries/ListUsers.js';

// Registers a user: POST /api/users (D-45). The controller makes the ULID of the new user (D-34).
export async function registerUserController(request) {
  // A body that is not JSON becomes null. Then zod refuses it, and the response gets status 400
  // (D-37).
  const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
  const userUlid = ulid();
  await command(new RegisterUser({ userUlid, email: body.email }));
  return Response.json({ ulid: userUlid }, { status: 201 });
}

// Changes the email address of a user: PUT /api/users/:ulid/email (D-45). The controller does not
// examine the path ULID. load() refuses a value that is not a ULID, and the response gets status
// 404 (D-35).
export async function changeUserEmailController(request) {
  const body = z.object({ email: z.email() }).parse(await request.json().catch(() => null));
  await command(new ChangeUserEmail({ userUlid: request.params.ulid, email: body.email }));
  return new Response(null, { status: 204 });
}

// Returns one user: GET /api/users/:ulid (D-45). The read model has no row for a path value that
// is not a ULID. Thus the response gets status 404 (D-35).
export async function getUserController(request) {
  return Response.json(await query(new GetUser({ userUlid: request.params.ulid })));
}

// Returns one page of users: GET /api/users?limit=20&after=<ULID> (D-45, D-46).
export async function listUsersController(request) {
  const { limit, after } = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      // z.ulid() also accepts small letters. The read model compares the bytes of the ULIDs. Thus
      // the schema accepts only capital letters (D-35).
      after: z.ulid().uppercase().optional(),
    })
    .parse(request.query);
  return Response.json(await query(new ListUsers({ limit, after })));
}
