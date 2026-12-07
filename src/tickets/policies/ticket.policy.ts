import { Policy } from '@nestjs/authorization';
import { Role } from '../../users/entities/role.enums.js';
import { User } from '../../users/entities/user.entity.js';
import { Ticket } from '../entities/ticket.entity.js';

@Policy()
export class TicketPolicy {
  before(user: User | null): boolean | undefined {
    if (user?.role === Role.ADMIN) {
      return true;
    }
    return undefined;
  }

  create(user: User | null): boolean {
    return user !== null;
  }

  list(user: User | null): boolean {
    return user !== null;
  }

  access(user: User | null): boolean {
    return user !== null;
  }

  view(user: User | null, ticket: Ticket): boolean {
    return user !== null && ticket.userId === user.id;
  }

  update(user: User | null, ticket: Ticket): boolean {
    return user !== null && ticket.userId === user.id;
  }

  requestDelete(user: User | null, ticket: Ticket): boolean {
    return user !== null && ticket.userId === user.id;
  }

  softDelete(_user: User | null): boolean {
    return false;
  }

  listDeleteRequests(_user: User | null): boolean {
    return false;
  }
}

