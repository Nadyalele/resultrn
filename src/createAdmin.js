require('dotenv').config();

const prisma = require('./config/prisma');
const bcrypt = require('bcryptjs')

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  await prisma.user.upsert({
    where: { email },
    update: { role: 'admin' },
    create: {
      email,
      name: 'Administrator',
      passwordHash: await bcrypt.hash(password, 10),
      role: 'admin'
    }
  });

  console.log('Admin created');
  await prisma.$disconnect();
}

createAdmin().catch(console.error);