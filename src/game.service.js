import { GameStatus, ParticipantRole } from '@prisma/client';
import prisma from './db.js';

/**
 * Registers a user as a Player in the given game.
 *
 * Guards (in order):
 *  1. Game must exist.
 *  2. Game status must be Waiting — throws if Live or any other terminal state.
 *  3. User must not already be registered.
 *
 * @param {string} userId
 * @param {string} gameId
 * @returns {Promise<import('@prisma/client').GameParticipant>}
 */
async function joinGame(userId, gameId) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
  });

  if (!game) {
    throw new Error(`Game not found: ${gameId}`);
  }

  // Explicit Live check per requirements
  if (game.status === GameStatus.Live) {
    throw new Error('Cannot join a game that is already Live');
  }

  if (game.status !== GameStatus.Waiting) {
    throw new Error(`Game is not accepting participants (status: ${game.status})`);
  }

  const existing = await prisma.gameParticipant.findUnique({
    where: {
      userId_gameId: { userId, gameId },
    },
  });

  if (existing) {
    throw new Error('User is already registered for this game');
  }

  return prisma.gameParticipant.create({
    data: {
      userId,
      gameId,
      role: ParticipantRole.Player,
    },
  });
}

export { joinGame };
