import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { TicketPriority, TicketStatus } from '../entities/ticket-status.enum.js';

export class GetTicketsQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt', 'title', 'status', 'priority'],
    default: 'createdAt'
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'title', 'status', 'priority'])
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'status' | 'priority' = 'createdAt';

  @ApiPropertyOptional({
    enum: ['ASC', 'DESC'],
    default: 'DESC'
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';

  @ApiPropertyOptional({
    enum: TicketStatus,
    description: 'Filter tickets by status'
  })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiPropertyOptional({
    enum: TicketPriority,
    description: 'Filter tickets by priority'
  })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiPropertyOptional({
    example: 'VPN',
    description: 'Search tickets by title'
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
