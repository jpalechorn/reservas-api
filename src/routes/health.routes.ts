import { Router } from 'express';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Verificar que el servidor esta arriba
 *     tags: [Sistema]
 *     responses:
 *       200:
 *         description: El servidor responde
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Health' }
 */
router.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

export default router;
