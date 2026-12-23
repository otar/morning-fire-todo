// The web controllers of the todos (D-47, D-136, T-05). A web controller returns a page view of
// src/views/pages/ with htmlPage(), or a redirect with status 303 (D-48, D-140). The authentication
// guard put the user of the session on the request. A controller puts the ULID of this user into
// the message (D-114).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import AddTodo from '#/commands/AddTodo.js';
import CompleteTodo from '#/commands/CompleteTodo.js';
import DeleteTodo from '#/commands/DeleteTodo.js';
import RenameTodo from '#/commands/RenameTodo.js';
import ReopenTodo from '#/commands/ReopenTodo.js';
import { htmlPage } from '#/lib/html.js';
import { redirect } from '#/lib/routes.js';
import GetTodo from '#/queries/GetTodo.js';
import ListTodos from '#/queries/ListTodos.js';
import { editTodoPage } from '#/views/pages/editTodo.js';
import { todosPage } from '#/views/pages/todos.js';

/** @typedef {{ ulid: string, title: string, done: boolean }} Todo */

// Returns the page with the todos of the user: GET /todos?limit=20&after=<ULID> (D-46). The view
// todosPage() makes the page (D-140).
export async function listTodosController(request) {
  const { limit, after } = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      // z.ulid() also accepts small letters. The read model compares the bytes of the ULIDs. Thus
      // the schema accepts only capital letters (D-35).
      after: z.ulid().uppercase().optional(),
    })
    .parse(request.query);
  const { todos, next } = /** @type {{ todos: Todo[], next: string | null }} */ (
    await query(new ListTodos({ userUlid: request.user.ulid, limit, after }))
  );
  return htmlPage(todosPage({ user: request.user, todos, limit, after, next }));
}

// Adds a todo: POST /todos (D-136). The controller makes the ULID of the new todo (D-34). Then the
// browser gets the page of the todos.
export async function addTodoController(request) {
  // A body that is not a form becomes null. Then zod refuses it, and the response gets status 400
  // (D-37, D-136).
  const { title } = z.object({ title: z.string().trim().min(1).max(200) }).parse(
    await request
      .formData()
      .then((form) => Object.fromEntries(form))
      .catch(() => null),
  );
  await command(new AddTodo({ todoUlid: ulid(), userUlid: request.user.ulid, title }));
  return redirect('todos.index');
}

// Returns the page with the form to change the title of a todo: GET /todos/:ulid/edit. The read
// model has no row for a path value that is not a ULID. Thus the response gets status 404 (D-35).
// The view editTodoPage() makes the page (D-140).
export async function getTodoController(request) {
  const todo = /** @type {Todo} */ (
    await query(new GetTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }))
  );
  return htmlPage(editTodoPage({ user: request.user, todo }));
}

// Changes the title of a todo: POST /todos/:ulid/title (D-136). The controller does not examine the
// path ULID. load() refuses a value that is not a ULID, and the response gets status 404 (D-35).
export async function renameTodoController(request) {
  const { title } = z.object({ title: z.string().trim().min(1).max(200) }).parse(
    await request
      .formData()
      .then((form) => Object.fromEntries(form))
      .catch(() => null),
  );
  await command(
    new RenameTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid, title }),
  );
  return redirect('todos.index');
}

// Marks a todo as done: POST /todos/:ulid/complete (D-136).
export async function completeTodoController(request) {
  await command(new CompleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('todos.index');
}

// Marks a todo as not done: POST /todos/:ulid/reopen (D-136).
export async function reopenTodoController(request) {
  await command(new ReopenTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('todos.index');
}

// Deletes a todo: POST /todos/:ulid/delete (D-136). An HTML form cannot send the method DELETE.
export async function deleteTodoController(request) {
  await command(new DeleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('todos.index');
}
