// The API routes (D-40, D-47). router.js calls this function with the API router, which has the
// base path /api. named() gives each route its name and its path (D-141). If two routes can match
// the same path, register the route with the fixed path first (D-47). Each API route needs an API
// token (T-02).
import {
  addTodoController,
  completeTodoController,
  deleteTodoController,
  getTodoController,
  listTodosController,
  renameTodoController,
  reopenTodoController,
} from '#/http/controllers/api/todos.js';
import { named } from '#/lib/routes.js';

/** @param {import('itty-router').RouterType} router */
export function apiRoutes(router) {
  router.get(named('api.todos.index', '/todos'), listTodosController);
  router.post(named('api.todos.store', '/todos'), addTodoController);
  router.get(named('api.todos.show', '/todos/:ulid'), getTodoController);
  router.put(named('api.todos.title', '/todos/:ulid/title'), renameTodoController);
  router.post(named('api.todos.complete', '/todos/:ulid/complete'), completeTodoController);
  router.post(named('api.todos.reopen', '/todos/:ulid/reopen'), reopenTodoController);
  router.delete(named('api.todos.destroy', '/todos/:ulid'), deleteTodoController);
}
