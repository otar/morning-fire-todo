// The page with the form to change the title of a todo: GET /todos/:ulid/edit (D-136, D-144).
import { html } from '#/lib/html.js';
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
  );
}
