const { execSync } = require('node:child_process');

// Una sola vez antes de todas las pruebas: crea la base de prueba si no existe
// y le aplica las migraciones.
module.exports = () => {
  require('./setup-env');
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env });
};
