import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { TicketPriority } from '../entities/ticket-status.enum.js';

export class CreateTicketDto {
  @ApiProperty({
    example: 'Cannot connect to office VPN',
    description: 'Short summary of the issue',
    maxLength: 200
  })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(200)
  title: string;

  @ApiProperty({
    example: 'Getting a connection timeout error when logging into the VPN.',
    description: 'Detailed description of the issue',
    maxLength: 5000
  })
  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  @MaxLength(5000)
  description: string;

  @ApiPropertyOptional({
    enum: TicketPriority,
    example: TicketPriority.HIGH,
    default: TicketPriority.MEDIUM
  })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;
}

