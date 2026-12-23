// The page with the form to change the title of a todo: GET /todos/:ulid/edit (D-136, D-140).
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';

/**
 * @param {{
 *   user: import('#/views/layouts/app.js').LayoutUser,
 *   todo: import('#/views/partials/todoItem.js').Todo,
 * }} data
 */
export function editTodoPage({ user, todo }) {
  return appLayout(
    { title: 'Edit todo', user },
    html`<h1>Edit todo</h1>
      <form class="stack" method="post" action="${route('todos.title', { ulid: todo.ulid })}">
        <div>
          <label for="title">Title</label>
          <input id="title" name="title" value="${todo.title}" maxlength="200" required />
        </div>
        <div class="inline">
          <button type="submit" class="primary">Save</button>
          <a href="${route('todos.index')}">Cancel</a>
        </div>
      </form>`,
  );
}
