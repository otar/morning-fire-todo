// The API routes (D-40, D-47). router.js calls this function with the API router, which has the
// base path /api. If two routes can match the same path, register the route with the fixed path
// first (D-47).
import {
  changeUserEmailController,
  getUserController,
  listUsersController,
  registerUserController,
} from '#/http/controllers/api/users.js';

/** @param {import('itty-router').RouterType} router */
export function apiRoutes(router) {
  router.post('/users', registerUserController);
  router.put('/users/:ulid/email', changeUserEmailController);
  router.get('/users/:ulid', getUserController);
  router.get('/users', listUsersController);
}
