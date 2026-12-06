import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { User } from './entities/user.entity.js';
import { Role } from './entities/role.enums.js';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async onModuleInit() {
    await this.seedAdminUser();
  }

  private async seedAdminUser() {
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      this.logger.warn(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be configured to seed the administrator account.',
      );
      return;
    }

    const existingAdmin = await this.usersRepo.findOne({
      where: { email: adminEmail },
    });

    if (existingAdmin) {
      return;
    }

    const passwordHash = await this.passwordHasher.hash(adminPassword);
    const admin = this.usersRepo.create({
      name: 'System Administrator',
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    });

    await this.usersRepo.save(admin);
    this.logger.log(`Seeded administrator account: ${adminEmail}`);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepo.find({ order: { createdAt: 'ASC' } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  async createRegularUser(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<User> {
    const user = this.usersRepo.create({
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      role: Role.USER,
    });
    return this.usersRepo.save(user);
  }
}
