import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public, SignInService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user account (role defaults to USER)' })
  @ApiCreatedResponse({ description: 'Registration successful and session cookie set' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'An account with this email already exists' })
  async register(@Body() dto: RegisterDto) {
    const user = await this.authService.register(dto);
    await this.signInService.signIn(user.id, { method: 'password' });
    return {
      message: 'Registration successful',
      user,
    };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiOkResponse({ description: 'Logged in successfully and session cookie set' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  async login(@Body() dto: LoginDto) {
    const user = await this.authService.validateUser(dto);
    await this.signInService.signIn(user.id, { method: 'password' });
    return {
      message: 'Logged in successfully',
      user,
    };
  }

  @Can.Anyone()
  @ApiCookieAuth('sid')
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiOperation({ summary: 'Log out and destroy the current session' })
  @ApiOkResponse({ description: 'Logged out successfully' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  async logout() {
    await this.signInService.signOut();
    return { message: 'Logged out successfully' };
  }
}