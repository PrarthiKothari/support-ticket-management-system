import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RequestDeleteTicketDto {
  @ApiPropertyOptional({
    example: 'Duplicate ticket created by mistake',
    description: 'Optional reason for requesting deletion',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

