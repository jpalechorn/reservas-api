import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import spaceRoutes from './routes/space.routes';
import authRoutes from './routes/auth.routes';
import reservationRoutes from './routes/reservation.routes';
import healthRoutes from './routes/health.routes';
import { swaggerSpec } from './docs/swagger';
import { allowedOrigins } from './lib/origins';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';

// app.ts ARMA la aplicación, pero no la enciende.
// Así las pruebas (Supertest) pueden usar la app sin abrir un puerto. La enciende index.ts.
export const app = express();

// En Render la API está detrás de un proxy: sin esto, todos los visitantes parecen la misma IP
// y el límite de intentos del login bloquearía a todos a la vez.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet()); // cabeceras de seguridad
app.use(cors({ origin: allowedOrigins(), exposedHeaders: ['X-Total-Count'] })); // qué páginas pueden usar la API
app.use(express.json({ limit: '100kb' })); // rechaza cuerpos demasiado grandes (413)

// Estado del servidor
app.use('/health', healthRoutes);

// Rutas de autenticación
app.use('/api/auth', authRoutes);

// Rutas de espacios
app.use('/api/spaces', spaceRoutes);

// Rutas de reservas
app.use('/api/reservations', reservationRoutes);

// Documentación: página de Swagger UI y especificación OpenAPI en JSON.
// Va antes de notFoundMiddleware; si no, /api-docs respondería 404.
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (_req, res) => {
  res.json(swaggerSpec);
});

// Siempre AL FINAL, después de todas las rutas: primero la ruta inexistente (404)
// y luego el middleware de errores (cuatro parámetros).
app.use(notFoundMiddleware);
app.use(errorMiddleware);
