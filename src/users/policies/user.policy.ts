import { Policy } from '@nestjs/authorization';
import { Role } from '../entities/role.enums.js';
import { User } from '../entities/user.entity.js';

@Policy()
export class UserPolicy {
  list(user: User | null): boolean {
    return user?.role === Role.ADMIN;
  }
}

