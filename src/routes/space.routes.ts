import { Router } from 'express';
import * as spaceController from '../controllers/space.controller';
import * as reservationController from '../controllers/reservation.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import { createSpaceSchema, updateSpaceSchema } from '../schemas/space.schema';
import { Role } from '@prisma/client';

const router = Router();
const id = validate(idParamSchema, 'params');

// Orden de cada ruta: ¿quién eres? -> ¿qué puedes hacer? -> ¿los datos son válidos? -> controlador.
// Cada ruta tiene encima su comentario @swagger; lo que se repite vive en src/docs/swagger.ts.

/**
 * @swagger
 * /api/spaces:
 *   get:
 *     summary: Listar todos los espacios
 *     tags: [Espacios]
 *     responses:
 *       200:
 *         description: Lista de espacios (vacia si no hay ninguno)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Space' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.get('/', spaceController.getAllSpaces);

/**
 * @swagger
 * /api/spaces/mios:
 *   get:
 *     summary: Listar los espacios del usuario autenticado
 *     tags: [Espacios]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Espacios cuyo propietario es el usuario del token
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Space' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       500: { $ref: '#/components/responses/InternalError' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
// "mios" va antes de "/:id"; si no, Express lo tomaría como un id
router.get('/mios', requireAuth, spaceController.getMySpaces);

/**
 * @swagger
 * /api/spaces/{id}:
 *   get:
 *     summary: Consultar un espacio por id
 *     tags: [Espacios]
 *     parameters:
 *       - $ref: '#/components/parameters/IdParam'
 *     responses:
 *       200:
 *         description: Espacio encontrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Space' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.get('/:id', id, spaceController.getSpaceById);

/**
 * @swagger
 * /api/spaces/{id}/reservas:
 *   get:
 *     summary: Horarios ocupados de un espacio (reservas confirmadas que aun no terminan)
 *     tags: [Espacios]
 *     parameters:
 *       - $ref: '#/components/parameters/IdParam'
 *     responses:
 *       200:
 *         description: Horarios ocupados, del mas cercano al mas lejano. No dice quien reservo
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/BusySlot' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.get('/:id/reservas', id, reservationController.getBusySlots);


/**
 * @swagger
 * /api/spaces:
 *   post:
 *     summary: Crear un espacio (OWNER o ADMIN); queda a nombre de quien lo crea
 *     tags: [Espacios]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SpaceInput' }
 *     responses:
 *       201:
 *         description: Espacio creado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Space' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       500: { $ref: '#/components/responses/InternalError' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.post(
  '/',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  validate(createSpaceSchema),
  spaceController.createSpace
);

/**
 * @swagger
 * /api/spaces/{id}:
 *   put:
 *     summary: Actualizar un espacio (el OWNER solo los suyos, el ADMIN cualquiera)
 *     tags: [Espacios]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/IdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SpaceUpdate' }
 *     responses:
 *       200:
 *         description: Espacio actualizado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Space' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 *       500: { $ref: '#/components/responses/InternalError' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
// El OWNER solo puede actualizar sus propios espacios (lo revisa el Service).
router.put(
  '/:id',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  id,
  validate(updateSpaceSchema),
  spaceController.updateSpace
);

/**
 * @swagger
 * /api/spaces/{id}:
 *   delete:
 *     summary: Eliminar un espacio (solo ADMIN)
 *     tags: [Espacios]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/IdParam'
 *     responses:
 *       204:
 *         description: Espacio eliminado, sin contenido en la respuesta
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       500: { $ref: '#/components/responses/InternalError' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.delete('/:id', requireAuth, requireRole(Role.ADMIN), id, spaceController.deleteSpace);

export default router;
