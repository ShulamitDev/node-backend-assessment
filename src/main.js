import prisma from './db.js';
import { joinGame } from './game.service.js';

async function main() {
  await prisma.$connect();

  // Timestamp suffix prevents unique-constraint failures if the same DB
  // volume is reused across multiple runs (e.g. docker-compose up without -v).
  const suffix = Date.now();

  const user = await prisma.user.create({
    data: { username: `player_${suffix}` },
  });

  const game = await prisma.game.create({
    data: {
      title: 'Test Session',
      status: 'Waiting',
    },
  });

  await joinGame(user.id, game.id);
  console.log('Success: User joined game');
}

main()
  .catch((err) => {
    console.error('Error:', err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
