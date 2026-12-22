// One item of the list of todos (T-05, D-140). Each button is a form with the method POST. Thus
// the page needs no script (D-136).
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';

/** @typedef {{ ulid: string, title: string, done: boolean }} Todo */

/** @param {Todo} todo */
export function todoItem({ ulid, title, done }) {
  return html`<li class="todo${done ? ' done' : ''}">
    <form method="post" action="${route(done ? 'todos.reopen' : 'todos.complete', { ulid })}">
      <button type="submit">${done ? 'Reopen' : 'Done'}</button>
    </form>
    <span class="title">${title}</span>
    <a href="${route('todos.edit', { ulid })}">Edit</a>
    <form method="post" action="${route('todos.destroy', { ulid })}">
      <button type="submit" class="danger">Delete</button>
    </form>
  </li>`;
}
