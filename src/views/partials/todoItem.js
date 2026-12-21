// One item of the list of todos (D-140, D-144). Each button is a form with the method POST. Thus
// the page needs no script (D-136).
import { html } from '#/lib/html.js';

/** @typedef {{ ulid: string, title: string, done: boolean }} Todo */

/** @param {Todo} todo */
export function todoItem({ ulid: todoUlid, title, done }) {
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
