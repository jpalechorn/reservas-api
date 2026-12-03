import { Request, Response } from 'express';
import * as reservationService from '../services/reservation.service';

// Igual que en espacios: Zod valida antes, el servicio lanza AppError y errorMiddleware responde.

export async function createReservation(req: Request, res: Response) {
  const reserva = await reservationService.createReservation(req.user!.id, req.body);
  return res.status(201).json(reserva);
}

export async function cancelReservation(req: Request, res: Response) {
  const { id, role } = req.user!;
  const reserva = await reservationService.cancelReservation(Number(req.params.id), id, role);
  return res.status(200).json(reserva);
}

export async function getMyReservations(req: Request, res: Response) {
  return res.status(200).json(await reservationService.listMyReservations(req.user!.id));
}

export async function getBusySlots(req: Request, res: Response) {
  return res.status(200).json(await reservationService.listBusySlots(Number(req.params.id)));
}
