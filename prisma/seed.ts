import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

// Datos de prueba. Se puede ejecutar las veces que quiera (npm run seed):
// usa upsert por los campos unicos (email del usuario, name del espacio),
// asi que no repite datos ni borra lo que ya exista.
const prisma = new PrismaClient();

const users = [
  { name: 'Administrador', email: 'admin@reservas.com', password: 'Admin123*', role: Role.ADMIN },
  { name: 'Propietario Uno', email: 'owner1@reservas.com', password: 'OwnerPrueba123*', role: Role.OWNER },
  { name: 'Propietario Dos', email: 'owner2@reservas.com', password: 'OwnerPrueba123*', role: Role.OWNER },
  { name: 'Cliente Prueba', email: 'cliente@reservas.com', password: 'ClientePrueba123*', role: Role.CLIENT }
];

// Cada espacio queda a nombre de un propietario (por correo).
const spaces = [
  { name: 'Sala de Juntas Norte', capacity: 12, location: 'Bloque B, piso 2', type: 'sala de reuniones', owner: 'owner1@reservas.com' },
  { name: 'Laboratorio de Redes', capacity: 30, location: 'Bloque C, piso 1', type: 'laboratorio', owner: 'owner1@reservas.com' },
  { name: 'Aula 201', capacity: 40, location: 'Bloque A, piso 2', type: 'aula', owner: 'owner2@reservas.com' },
  { name: 'Auditorio Principal', capacity: 150, location: 'Bloque D', type: 'auditorio', owner: 'owner2@reservas.com' }
];

async function main() {
  const ids = new Map<string, number>();

  for (const u of users) {
    const password = await bcrypt.hash(u.password, 10);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: { name: u.name, email: u.email, password, role: u.role }
    });
    ids.set(u.email, user.id);
  }

  for (const { owner, ...space } of spaces) {
    const ownerId = ids.get(owner)!;
    await prisma.space.upsert({
      where: { name: space.name },
      update: { ...space, ownerId },
      create: { ...space, ownerId }
    });
  }

  console.log(`Seed listo: ${users.length} usuarios y ${spaces.length} espacios.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
