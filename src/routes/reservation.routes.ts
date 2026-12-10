import { Router } from 'express';
import * as reservationController from '../controllers/reservation.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../schemas/common.schema';
import { createReservationSchema } from '../schemas/reservation.schema';

const router = Router();
const id = validate(idParamSchema, 'params');

// Todas las rutas de reservas exigen sesion: cualquier rol puede reservar.

/**
 * @swagger
 * /api/reservations:
 *   post:
 *     summary: Reservar un espacio en un horario (no puede cruzarse con otra reserva confirmada)
 *     tags: [Reservas]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReservationInput' }
 *     responses:
 *       201:
 *         description: Reserva confirmada
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/ReservationOverlap' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.post('/', requireAuth, validate(createReservationSchema), reservationController.createReservation);

/**
 * @swagger
 * /api/reservations/mias:
 *   get:
 *     summary: Listar las reservas del usuario autenticado (confirmadas y canceladas)
 *     tags: [Reservas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Reservas del usuario, de la mas reciente a la mas antigua
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Reservation' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.get('/mias', requireAuth, reservationController.getMyReservations);

/**
 * @swagger
 * /api/reservations/{id}/cancelar:
 *   patch:
 *     summary: Cancelar una reserva (solo quien la hizo o un ADMIN)
 *     tags: [Reservas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/ReservationIdParam'
 *     responses:
 *       200:
 *         description: Reserva cancelada; el horario queda libre
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/NotReservationOwner' }
 *       404: { $ref: '#/components/responses/ReservationNotFound' }
 *       409: { $ref: '#/components/responses/ReservationAlreadyCancelled' }
 *       503: { $ref: '#/components/responses/ServiceUnavailable' }
 */
router.patch('/:id/cancelar', requireAuth, id, reservationController.cancelReservation);

export default router;
