// CORS_ORIGIN trae una o varias páginas separadas por coma:
// CORS_ORIGIN="http://localhost:5500,https://mi-frontend.com"
export function allowedOrigins(): string[] {
  return (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}
