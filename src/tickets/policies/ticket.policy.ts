import { Policy } from '@nestjs/authorization';
import { Role } from '../../users/entities/role.enums.js';
import { User } from '../../users/entities/user.entity.js';
import { Ticket } from '../entities/ticket.entity.js';

@Policy()
export class TicketPolicy {
  create(user: User | null): boolean {
    return user !== null;
  }

  list(user: User | null): boolean {
    return user !== null;
  }

  listAll(user: User | null): boolean {
    return user?.role === Role.ADMIN;
  }

  access(user: User | null): boolean {
    return user !== null;
  }

  view(user: User | null, ticket: Ticket): boolean {
    if (!user) {
      return false;
    }
    return user.role === Role.ADMIN || ticket.userId === user.id;
  }

  update(user: User | null, ticket: Ticket): boolean {
    return (user !== null && user.role !== Role.ADMIN && ticket.userId === user.id);
  }

  requestDelete(user: User | null, ticket: Ticket): boolean {
    return (user !== null && user.role !== Role.ADMIN && ticket.userId === user.id);
  }

  updateStatus(user: User | null): boolean {
    return user?.role === Role.ADMIN;
  }

  softDelete(user: User | null): boolean {
    return user?.role === Role.ADMIN;
  }

  listDeleteRequests(user: User | null): boolean {
    return user?.role === Role.ADMIN;
  }
}