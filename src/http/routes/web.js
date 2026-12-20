// The web routes: the paths outside /api (D-40, D-47). router.js calls this function with the web
// router. A file in public/ comes before the Worker. Thus a web route cannot use the path of a file
// in public/ (D-45, D-78). The project has no public/index.html. Thus the web route GET / sends the
// browser to the todos (D-136). A form uses the method POST. After a change, the response sends the
// browser to the next page with status 303 (D-136).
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

/** @param {import('itty-router').RouterType} router */
export function webRoutes(router) {
  router.get('/', homeController);
  router.get('/signup', signUpFormController);
  router.post('/signup', registerUserController);
  router.get('/login', logInFormController);
  router.post('/login', startSessionController);
  router.post('/logout', endSessionController);
  router.get('/account', getUserController);
  router.post('/account/api-token', createApiTokenController);
  router.post('/account/api-token/revoke', revokeApiTokenController);
  router.get('/todos', listTodosController);
  router.post('/todos', addTodoController);
  router.get('/todos/:ulid/edit', getTodoController);
  router.post('/todos/:ulid/title', renameTodoController);
  router.post('/todos/:ulid/complete', completeTodoController);
  router.post('/todos/:ulid/reopen', reopenTodoController);
  router.post('/todos/:ulid/delete', deleteTodoController);
}
