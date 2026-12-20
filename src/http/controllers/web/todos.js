// The web controllers of the todos (D-47, D-136, D-140). A web controller returns an HTML page in
// the layout, or a redirect with status 303. The tag html`...` escapes each value in the page
// (D-48, D-128). The authentication guard put the user of the session on the request. A
// controller puts the ULID of this user into the message (D-114).
import { command, query } from '@otar/zeg';
import { ulid } from 'durable-events';
import { z } from 'zod';
import AddTodo from '#/commands/AddTodo.js';
import CompleteTodo from '#/commands/CompleteTodo.js';
import DeleteTodo from '#/commands/DeleteTodo.js';
import RenameTodo from '#/commands/RenameTodo.js';
import ReopenTodo from '#/commands/ReopenTodo.js';
import { html, htmlPage, layout, redirect } from '#/lib/html.js';
import GetTodo from '#/queries/GetTodo.js';
import ListTodos from '#/queries/ListTodos.js';

/** @typedef {{ ulid: string, title: string, done: boolean }} Todo */

// Returns one item of the list of todos. Each button is a form with the method POST. Thus the page
// needs no script (D-136).
/** @param {Todo} todo */
function todoItem({ ulid: todoUlid, title, done }) {
  return html`<li class="todo${done ? ' done' : ''}">
    <form method="post" action="/todos/${todoUlid}/${done ? 'reopen' : 'complete'}">
      <button type="submit">${done ? 'Reopen' : 'Done'}</button>
    </form>
    <span class="title">${title}</span>
    <a href="/todos/${todoUlid}/edit">Edit</a>
    <form method="post" action="/todos/${todoUlid}/delete">
      <button type="submit" class="danger">Delete</button>
    </form>
  </li>`;
}

// Returns the page with the todos of the user: GET /todos?limit=20&after=<ULID> (D-46). The page
// has the form to add a todo, and a link to the next page.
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
  return htmlPage(
    'Todos',
    layout(
      request.user,
      html`<h1>Todos</h1>
        <form class="inline" method="post" action="/todos">
          <input
            name="title"
            aria-label="Title of the new todo"
            placeholder="A new todo"
            maxlength="200"
            required
          />
          <button type="submit" class="primary">Add</button>
        </form>
        ${
          todos.length === 0
            ? html`<p class="muted">You have no todos.</p>`
            : html`<ul class="todos">
                ${todos.map(todoItem)}
              </ul>`
        }
        <p>
          ${after !== undefined && html`<a href="/todos?limit=${limit}">First page</a>`}
          ${next !== null && html`<a href="/todos?limit=${limit}&amp;after=${next}">Next page</a>`}
        </p>`,
    ),
  );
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
  return redirect('/todos');
}

// Returns the page with the form to change the title of a todo: GET /todos/:ulid/edit. The read
// model has no row for a path value that is not a ULID. Thus the response gets status 404 (D-35).
export async function getTodoController(request) {
  const todo = /** @type {Todo} */ (
    await query(new GetTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }))
  );
  return htmlPage(
    'Edit todo',
    layout(
      request.user,
      html`<h1>Edit todo</h1>
        <form class="stack" method="post" action="/todos/${todo.ulid}/title">
          <div>
            <label for="title">Title</label>
            <input id="title" name="title" value="${todo.title}" maxlength="200" required />
          </div>
          <div class="inline">
            <button type="submit" class="primary">Save</button>
            <a href="/todos">Cancel</a>
          </div>
        </form>`,
    ),
  );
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
  return redirect('/todos');
}

// Marks a todo as done: POST /todos/:ulid/complete (D-136).
export async function completeTodoController(request) {
  await command(new CompleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('/todos');
}

// Marks a todo as not done: POST /todos/:ulid/reopen (D-136).
export async function reopenTodoController(request) {
  await command(new ReopenTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('/todos');
}

// Deletes a todo: POST /todos/:ulid/delete (D-136). An HTML form cannot send the method DELETE.
export async function deleteTodoController(request) {
  await command(new DeleteTodo({ todoUlid: request.params.ulid, userUlid: request.user.ulid }));
  return redirect('/todos');
}
