import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import AppDataSource from './data-source.js';
import { User } from '../users/entities/user.entity.js';
import { Role } from '../users/entities/role.enums.js';
import { Ticket } from '../tickets/entities/ticket.entity.js';
import {
  TicketPriority,
  TicketStatus,
} from '../tickets/entities/ticket-status.enum.js';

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
    const ticketsRepo = AppDataSource.getRepository(Ticket);
    const passwordHasher = new PasswordHasher();

    // 1. Seed Administrator account
    let admin = await usersRepo.findOne({ where: { email: adminEmail } });
    if (admin) {
      console.log(`Administrator account already exists: ${adminEmail}`);
    } else {
      admin = usersRepo.create({
        name: 'System Administrator',
        email: adminEmail,
        passwordHash: await passwordHasher.hash(adminPassword),
        role: Role.ADMIN,
      });
      await usersRepo.save(admin);
      console.log(`Seeded administrator account: ${adminEmail}`);
    }

    // 2. Seed sample regular users
    const sampleUsersInput = [
      {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password@123',
      },
      {
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'Password@123',
      },
    ];

    const sampleUsers: User[] = [];
    for (const item of sampleUsersInput) {
      let user = await usersRepo.findOne({ where: { email: item.email } });
      if (!user) {
        user = usersRepo.create({
          name: item.name,
          email: item.email,
          passwordHash: await passwordHasher.hash(item.password),
          role: Role.USER,
        });
        user = await usersRepo.save(user);
        console.log(`Seeded sample user: ${item.email}`);
      } else {
        console.log(`Sample user already exists: ${item.email}`);
      }
      sampleUsers.push(user);
    }

    // 3. Seed sample tickets if tickets table is empty
    const existingTicketCount = await ticketsRepo.count({ withDeleted: true });
    if (existingTicketCount > 0) {
      console.log(
        `Tickets table already has ${existingTicketCount} record(s); skipping sample tickets.`,
      );
      return;
    }

    const [alice, bob] = sampleUsers;

    const sampleTickets = [
      ticketsRepo.create({
        title: 'Cannot connect to office VPN',
        description:
          'Getting a connection timeout error when logging into the corporate VPN from home.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.HIGH,
        userId: alice.id,
      }),
      ticketsRepo.create({
        title: 'Request access to staging database',
        description:
          'Need read-only credentials for the staging PostgreSQL database to verify reports.',
        status: TicketStatus.IN_PROGRESS,
        priority: TicketPriority.MEDIUM,
        userId: alice.id,
      }),
      ticketsRepo.create({
        title: 'Password reset email delayed',
        description:
          'Reset emails took over 20 minutes to arrive earlier today; looks resolved now.',
        status: TicketStatus.RESOLVED,
        priority: TicketPriority.LOW,
        userId: alice.id,
        deleteRequested: true,
        deleteReason: 'Issue resolved itself, duplicate ticket',
        deleteRequestedAt: new Date(),
      }),
      ticketsRepo.create({
        title: 'Monitor flickering on workstation',
        description:
          'External DisplayPort monitor flickers intermittently after waking from sleep.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.MEDIUM,
        userId: bob.id,
      }),
      ticketsRepo.create({
        title: 'Software license renewal for IDE',
        description:
          'Annual JetBrains license expires next week and needs renewal approval.',
        status: TicketStatus.IN_PROGRESS,
        priority: TicketPriority.LOW,
        userId: bob.id,
      }),
    ];

    await ticketsRepo.save(sampleTickets);
    console.log(`Seeded ${sampleTickets.length} sample tickets.`);
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
