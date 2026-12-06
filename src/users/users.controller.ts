import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiCookieAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { UserPolicy } from './policies/user.policy.js';
import { User } from './entities/user.entity.js';

@ApiTags('Users')
@ApiCookieAuth('sid')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Can(UserPolicy, 'list')
  @Get()
  @ApiOperation({ summary: 'Get all registered users (Admin only)' })
  @ApiOkResponse({ description: 'List of all users', type: [User] })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'Only admins can access all users' })
  findAll() {
    return this.usersService.findAll();
  }
}
