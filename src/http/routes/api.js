// The API routes (D-40, D-47). router.js calls this function with the API router, which has the
// base path /api. If two routes can match the same path, register the route with the fixed path
// first (D-47). Each API route needs an API token (D-137).
import {
  addTodoController,
  completeTodoController,
  deleteTodoController,
  getTodoController,
  listTodosController,
  renameTodoController,
  reopenTodoController,
} from '#/http/controllers/api/todos.js';

/** @param {import('itty-router').RouterType} router */
export function apiRoutes(router) {
  router.get('/todos', listTodosController);
  router.post('/todos', addTodoController);
  router.get('/todos/:ulid', getTodoController);
  router.put('/todos/:ulid/title', renameTodoController);
  router.post('/todos/:ulid/complete', completeTodoController);
  router.post('/todos/:ulid/reopen', reopenTodoController);
  router.delete('/todos/:ulid', deleteTodoController);
}
