// The web routes: the paths outside /api (D-40, D-47). router.js calls this function with the web
// router. named() gives each route its name and its path (D-141). A file in public/ comes before the
// Worker. Thus a web route cannot use the path of a file in public/ (D-45, D-78). The project has no
// public/index.html. Thus the web route GET / sends the browser to the todos (T-01). A form uses the
// method POST. After a change, the response sends the browser to the next page with status 303
// (D-136).
import {
  addTodoController,
  completeTodoController,
  deleteTodoController,
  getTodoController,
  listTodosController,
  renameTodoController,
  reopenTodoController,
} from '#/http/controllers/web/todos.js';
import {
  createApiTokenController,
  endSessionController,
  getUserController,
  homeController,
  logInFormController,
  registerUserController,
  revokeApiTokenController,
  signUpFormController,
  startSessionController,
} from '#/http/controllers/web/users.js';
import { named } from '#/lib/routes.js';

/** @param {import('itty-router').RouterType} router */
export function webRoutes(router) {
  router.get(named('home.show', '/'), homeController);
  router.get(named('signup.show', '/signup'), signUpFormController);
  router.post(named('signup.store', '/signup'), registerUserController);
  router.get(named('login.show', '/login'), logInFormController);
  router.post(named('login.store', '/login'), startSessionController);
  router.post(named('logout.store', '/logout'), endSessionController);
  router.get(named('account.show', '/account'), getUserController);
  router.post(named('api-token.store', '/account/api-token'), createApiTokenController);
  router.post(named('api-token.revoke', '/account/api-token/revoke'), revokeApiTokenController);
  router.get(named('todos.index', '/todos'), listTodosController);
  router.post(named('todos.store', '/todos'), addTodoController);
  router.get(named('todos.edit', '/todos/:ulid/edit'), getTodoController);
  router.post(named('todos.title', '/todos/:ulid/title'), renameTodoController);
  router.post(named('todos.complete', '/todos/:ulid/complete'), completeTodoController);
  router.post(named('todos.reopen', '/todos/:ulid/reopen'), reopenTodoController);
  router.post(named('todos.destroy', '/todos/:ulid/delete'), deleteTodoController);
}
