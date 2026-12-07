import { type ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AuthenticationProvider, AuthenticationRegistry, type AuthenticationResult } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import { User } from '../users/entities/user.entity.js';

@Injectable()
export class SessionAuthProvider extends AuthenticationProvider<User> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext): Promise<AuthenticationResult<User> | null> {
    const request = context.switchToHttp().getRequest<Request>();
    const userId = request.session?.userId;
    if (!userId) {
      return null;
    }

    const user = await this.usersService.findById(userId);
    if (!user) {
      return null;
    }

    return {
      user,
      session: { id: request.sessionID, userId: user.id },
    };
  }
}
