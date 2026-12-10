import type { Prisma, Space } from '@prisma/client';
import { prisma } from '../lib/prisma';

// Consultas a la tabla Space. El servicio decide las reglas; aqui solo se habla con la base.

// Una pagina de espacios con busqueda por nombre o ubicacion (sin importar mayusculas)
// y filtro por tipo. La lista y el total se piden al mismo tiempo.
export async function findPage(query: {
  search?: string;
  type?: string;
  page: number;
  limit: number;
}): Promise<{ spaces: Space[]; total: number }> {
  const { search, type, page, limit } = query;
  const where: Prisma.SpaceWhereInput = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { location: { contains: search, mode: 'insensitive' } }
          ]
        }
      : {}),
    ...(type ? { type: { equals: type, mode: 'insensitive' } } : {})
  };

  const [spaces, total] = await Promise.all([
    prisma.space.findMany({ where, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
    prisma.space.count({ where })
  ]);
  return { spaces, total };
}

export function findByOwner(ownerId: number): Promise<Space[]> {
  return prisma.space.findMany({ where: { ownerId }, orderBy: { id: 'asc' } });
}

export function findById(id: number): Promise<Space | null> {
  return prisma.space.findUnique({ where: { id } });
}

export function create(data: Prisma.SpaceUncheckedCreateInput): Promise<Space> {
  return prisma.space.create({ data });
}

export function update(id: number, data: Prisma.SpaceUncheckedUpdateInput): Promise<Space> {
  return prisma.space.update({ where: { id }, data });
}

export async function remove(id: number): Promise<void> {
  await prisma.space.delete({ where: { id } });
}
