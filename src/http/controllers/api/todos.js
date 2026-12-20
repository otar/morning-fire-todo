// The API controllers of the todos (D-47, D-140). A controller validates the body and the query
// string with an inline zod schema (D-30). Then it makes a message and dispatches the message
// (D-21). A controller catches no error. The option catch of the API router gives the status of
// each error (D-43). The authentication guard put the user of the API token on the request. A
// controller puts the ULID of this user into the message (D-114).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import AddTodo from '#/commands/AddTodo.js';
import CompleteTodo from '#/commands/CompleteTodo.js';
import DeleteTodo from '#/commands/DeleteTodo.js';
import RenameTodo from '#/commands/RenameTodo.js';
import ReopenTodo from '#/commands/ReopenTodo.js';
import GetTodo from '#/queries/GetTodo.js';
import ListTodos from '#/queries/ListTodos.js';

// Returns one page of the todos of the user: GET /api/todos?limit=20&after=<ULID> (D-46).
export async function listTodosController(request) {
  const { limit, after } = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      // z.ulid() also accepts small letters. The read model compares the bytes of the ULIDs. Thus
      // the schema accepts only capital letters (D-35).
      after: z.ulid().uppercase().optional(),
    })
    .parse(request.query);
  return Response.json(await query(new ListTodos({ userUlid: request.user.ulid, limit, after })));
}

// Adds a todo: POST /api/todos. The controller makes the ULID of the new todo (D-34).
export async function addTodoController(request) {
  // A body that is not JSON becomes null. Then zod refuses it, and the response gets status 400
  // (D-37).
  const { title } = z
    .object({ title: z.string().trim().min(1).max(200) })
    .parse(await request.json().catch(() => null));
  const todoUlid = ulid();
  await command(new AddTodo({ todoUlid, userUlid: request.user.ulid, title }));
  return Response.json({ ulid: todoUlid }, { status: 201 });
}

// Returns one todo: GET /api/todos/:ulid. The read model has no row for a path value that is not a
// ULID. Thus the response gets status 404 (D-35).
export async function getTodoController(request) {
  return Response.json(
    await query(new GetTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid })),
  );
}

// Changes the title of a todo: PUT /api/todos/:ulid/title (D-49). The controller does not examine
// the path ULID. load() refuses a value that is not a ULID, and the response gets status 404 (D-35).
export async function renameTodoController(request) {
  const { title } = z
    .object({ title: z.string().trim().min(1).max(200) })
    .parse(await request.json().catch(() => null));
  await command(
    new RenameTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid, title }),
  );
  return new Response(null, { status: 204 });
}

// Marks a todo as done: POST /api/todos/:ulid/complete (D-49).
export async function completeTodoController(request) {
  await command(new CompleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return new Response(null, { status: 204 });
}

// Marks a todo as not done: POST /api/todos/:ulid/reopen (D-49).
export async function reopenTodoController(request) {
  await command(new ReopenTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return new Response(null, { status: 204 });
}

// Deletes a todo: DELETE /api/todos/:ulid (D-49).
export async function deleteTodoController(request) {
  await command(new DeleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return new Response(null, { status: 204 });
}
