import 'dotenv/config'; // siempre primero: carga el .env antes que todo lo demás
import { app } from './app';

// Si falta una variable obligatoria, la API no arranca y dice cuál falta.
for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`Falta la variable de entorno ${name}. Revise el archivo .env (o el panel de Render).`);
    process.exit(1);
  }
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`ReservasAPI corriendo en http://localhost:${PORT}`);
  console.log(`Documentación en http://localhost:${PORT}/api-docs`);
});
