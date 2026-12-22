// The page with the todos of the user: GET /todos (D-46, T-05, D-140). The page has the form to
// add a todo, the list of the todos, and the links to the other pages of the list.
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';
import { pagination } from '#/views/partials/pagination.js';
import { todoItem } from '#/views/partials/todoItem.js';

/**
 * @param {{
 *   user: import('#/views/layouts/app.js').LayoutUser,
 *   todos: import('#/views/partials/todoItem.js').Todo[],
 *   limit: number,
 *   after?: string,
 *   next: string | null,
 * }} data
 */
export function todosPage({ user, todos, limit, after, next }) {
  return appLayout(
    { title: 'Todos', user },
    html`<h1>Todos</h1>
      <form class="inline" method="post" action="${route('todos.store')}">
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
      ${pagination({ name: 'todos.index', limit, after, next })}`,
  );
}
