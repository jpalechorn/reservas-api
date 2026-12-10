import rateLimit from 'express-rate-limit';
import { AppError } from '../errors/app-error';

// Freno al que intenta adivinar contraseñas: 10 intentos FALLIDOS por IP cada 15 minutos.
// Los inicios de sesión correctos no cuentan.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    // Sale con el mismo formato de todos los errores: { error: { code, message } }
    next(new AppError(429, 'Demasiados intentos. Espere 15 minutos', 'TOO_MANY_REQUESTS'));
  }
});
