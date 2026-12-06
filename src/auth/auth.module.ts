import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UsersModule } from '../users/users.module.js';
import { Session } from './entities/session.entity.js';
import { TypeOrmSessionStore } from './session.store.js';
import { SessionAuthProvider } from './session-auth.provider.js';

@Module({
  imports: [TypeOrmModule.forFeature([Session]), UsersModule],
  controllers: [AuthController],
  providers: [AuthService, TypeOrmSessionStore, SessionAuthProvider],
})
export class AuthModule {}
