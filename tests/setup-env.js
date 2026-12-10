// Las pruebas borran datos: por eso usan SU PROPIA base, que debe terminar en _test.
// Si no hay DATABASE_URL_TEST, se toma la DATABASE_URL del .env y se cambia el nombre
// de la base por reservas_test (mismo usuario, clave y puerto).
require('dotenv').config({ quiet: true });

function testUrl() {
  if (process.env.DATABASE_URL_TEST) return process.env.DATABASE_URL_TEST;
  if (!process.env.DATABASE_URL) {
    throw new Error('Defina DATABASE_URL_TEST (o DATABASE_URL en el .env) para correr las pruebas');
  }
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/reservas_test';
  return url.toString();
}

const url = testUrl();
if (!new URL(url).pathname.endsWith('_test')) {
  throw new Error('DATABASE_URL_TEST debe apuntar a una base que termine en _test');
}

process.env.DATABASE_URL = url;
process.env.JWT_SECRET = 'secreto-solo-para-pruebas';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5500';
process.env.NODE_ENV = 'test';
