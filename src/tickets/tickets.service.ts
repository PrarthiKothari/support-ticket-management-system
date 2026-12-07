import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthorizationService } from '@nestjs/authorization';
import { Ticket } from './entities/ticket.entity.js';
import { TicketPriority, TicketStatus } from './entities/ticket-status.enum.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { RequestDeleteTicketDto } from './dto/request-delete-ticket.dto.js';
import { GetTicketsQueryDto } from './dto/get-tickets-query.dto.js';
import { TicketPolicy } from './policies/ticket.policy.js';
import { User } from '../users/entities/user.entity.js';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepo: Repository<Ticket>,
    private readonly authz: AuthorizationService,
  ) {}

  async create(user: User, dto: CreateTicketDto): Promise<Ticket> {
    const ticket = this.ticketsRepo.create({
      title: dto.title.trim(),
      description: dto.description.trim(),
      priority: dto.priority ?? TicketPriority.MEDIUM,
      status: TicketStatus.OPEN,
      userId: user.id
    });
    return this.ticketsRepo.save(ticket);
  }

  async findMyTickets(user: User, query: GetTicketsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'DESC';

    const [data, total] = await this.ticketsRepo.findAndCount({
      where: {
        userId: user.id,
        ...(query.status ? { status: query.status } : {}),
      },
      order: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });

    const rawCounts = await this.ticketsRepo
      .createQueryBuilder('ticket')
      .select('ticket.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('ticket.userId = :userId', { userId: user.id })
      .groupBy('ticket.status')
      .getRawMany<{ status: TicketStatus; count: string }>();

    const statusCounts: Record<TicketStatus, number> = {
      [TicketStatus.OPEN]: 0,
      [TicketStatus.IN_PROGRESS]: 0,
      [TicketStatus.RESOLVED]: 0,
    };

    for (const row of rawCounts) {
      statusCounts[row.status] = Number(row.count);
    }

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      statusCounts,
    };
  }

  async findOne(id: string, user: User): Promise<Ticket> {
    const ticket = await this.ticketsRepo.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    await this.authz.authorize(TicketPolicy, 'view', user, ticket);
    return ticket;
  }

  async update(id: string, user: User, dto: UpdateTicketDto): Promise<Ticket> {
    const ticket = await this.ticketsRepo.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    await this.authz.authorize(TicketPolicy, 'update', user, ticket);

    if (dto.title !== undefined) {
      ticket.title = dto.title.trim();
    }
    if (dto.description !== undefined) {
      ticket.description = dto.description.trim();
    }
    if (dto.priority !== undefined) {
      ticket.priority = dto.priority;
    }
    if (dto.status !== undefined) {
      ticket.status = dto.status;
    }

    return this.ticketsRepo.save(ticket);
  }

  async requestDelete(id: string, user: User, dto: RequestDeleteTicketDto): Promise<{ message: string; ticket: Ticket }> {
    const ticket = await this.ticketsRepo.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }
    await this.authz.authorize(TicketPolicy, 'requestDelete', user, ticket);

    if (ticket.deleteRequested) {
      throw new BadRequestException('Deletion has already been requested for this ticket');
    }

    ticket.deleteRequested = true;
    ticket.deleteReason = dto.reason?.trim() || null;
    ticket.deleteRequestedAt = new Date();

    const updated = await this.ticketsRepo.save(ticket);
    return {
      message: 'Delete request submitted to admin',
      ticket: updated,
    };
  }

  async findDeleteRequests(): Promise<Ticket[]> {
    return this.ticketsRepo.find({
      where: { deleteRequested: true },
      order: { deleteRequestedAt: 'ASC' },
    });
  }

  async softDelete(id: string): Promise<{ message: string; id: string }> {
    const ticket = await this.ticketsRepo.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    await this.ticketsRepo.softDelete(id);
    return { message: 'Ticket soft deleted successfully', id };
  }
}

