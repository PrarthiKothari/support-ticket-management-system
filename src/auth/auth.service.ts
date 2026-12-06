import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { User } from '../users/entities/user.entity.js';

export type SafeUser = Omit<User, 'passwordHash'>;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(dto: RegisterDto): Promise<SafeUser> {
    const existing = await this.usersService.findByEmailWithPassword(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);
    const user = await this.usersService.createRegularUser({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    return this.sanitize(user);
  }

  async validateUser(dto: LoginDto): Promise<SafeUser> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);
    const isMatch = await this.passwordHasher.verify(dto.password, user?.passwordHash);

    if (!user || !isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.sanitize(user);
  }

  private sanitize(user: User): SafeUser {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }
}