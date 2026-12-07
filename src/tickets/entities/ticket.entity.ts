import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, CreateDateColumn, DeleteDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { TicketPriority, TicketStatus } from './ticket-status.enum.js';

@Entity('tickets')
export class Ticket {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Cannot connect to office VPN' })
  @Column({ type: 'varchar', length: 200 })
  title: string;

  @ApiProperty({
    example: 'Getting a connection timeout error when logging into the VPN.',
  })
  @Column({ type: 'text' })
  description: string;

  @ApiProperty({ enum: TicketStatus, example: TicketStatus.OPEN })
  @Column({
    type: 'enum',
    enum: TicketStatus,
    default: TicketStatus.OPEN,
  })
  status: TicketStatus;

  @ApiProperty({ enum: TicketPriority, example: TicketPriority.MEDIUM })
  @Column({
    type: 'enum',
    enum: TicketPriority,
    default: TicketPriority.MEDIUM,
  })
  priority: TicketPriority;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @ApiProperty({ example: false })
  @Column({ type: 'boolean', default: false })
  deleteRequested: boolean;

  @ApiPropertyOptional({
    example: 'Duplicate ticket created by mistake',
    nullable: true,
  })
  @Column({ type: 'text', nullable: true })
  deleteReason: string | null;

  @ApiPropertyOptional({ nullable: true })
  @Column({ type: 'timestamptz', nullable: true })
  deleteRequestedAt: Date | null;

  @ApiPropertyOptional({ nullable: true })
  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}

