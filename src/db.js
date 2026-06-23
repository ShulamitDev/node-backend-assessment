import { PrismaClient } from '@prisma/client';

// Single shared instance — avoids connection pool exhaustion
// from multiple PrismaClient instantiations across modules.
const prisma = new PrismaClient({
  log: ['error'],
});

export default prisma;
