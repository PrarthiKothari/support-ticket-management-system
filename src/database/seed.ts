import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import AppDataSource from './data-source.js';
import { User } from '../users/entities/user.entity.js';
import { Role } from '../users/entities/role.enums.js';

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before seeding.',
    );
  }

  await AppDataSource.initialize();

  try {
    const usersRepo = AppDataSource.getRepository(User);
    const existing = await usersRepo.findOne({ where: { email: adminEmail } });

    if (existing) {
      console.log(`Administrator account already exists: ${adminEmail}`);
      return;
    }

    const passwordHasher = new PasswordHasher();
    const passwordHash = await passwordHasher.hash(adminPassword);

    const admin = usersRepo.create({
      name: 'System Administrator',
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    });

    await usersRepo.save(admin);
    console.log(`Seeded administrator account: ${adminEmail}`);
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

