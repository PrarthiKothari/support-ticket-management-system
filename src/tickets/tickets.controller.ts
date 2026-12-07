import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBadRequestResponse, ApiCookieAuth, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { TicketsService } from './tickets.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { RequestDeleteTicketDto } from './dto/request-delete-ticket.dto.js';
import { GetTicketsQueryDto } from './dto/get-tickets-query.dto.js';
import { TicketPolicy } from './policies/ticket.policy.js';
import { Ticket } from './entities/ticket.entity.js';
import { User } from '../users/entities/user.entity.js';

@ApiTags('Tickets')
@ApiCookieAuth('sid')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Can(TicketPolicy, 'create')
  @Post()
  @ApiOperation({ summary: 'Create a new support ticket' })
  @ApiCreatedResponse({ description: 'Ticket created', type: Ticket })
  @ApiBadRequestResponse({ description: 'Invalid ticket payload' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  create(@CurrentUser() user: User, @Body() dto: CreateTicketDto) {
    return this.ticketsService.create(user, dto);
  }

  @Can(TicketPolicy, 'list')
  @Get()
  @ApiOperation({ summary: 'View current user tickets with pagination, sorting, and status counts' })
  @ApiOkResponse({ description: 'Paginated user tickets and counts by status' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  findMyTickets(
    @CurrentUser() user: User,
    @Query() query: GetTicketsQueryDto
  ) {
    return this.ticketsService.findMyTickets(user, query);
  }

  @Can(TicketPolicy, 'listDeleteRequests')
  @Get('delete-requests')
  @ApiOperation({ summary: 'List all tickets flagged for deletion (Admin only)' })
  @ApiOkResponse({ description: 'Tickets with pending delete requests', type: [Ticket] })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'Admin access required' })
  findDeleteRequests() {
    return this.ticketsService.findDeleteRequests();
  }

  @Can(TicketPolicy, 'access')
  @Get(':id')
  @ApiOperation({ summary: 'View details of a ticket owned by current user' })
  @ApiOkResponse({ description: 'Ticket details', type: Ticket })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'You do not have access to another user’s ticket' })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User) {
    return this.ticketsService.findOne(id, user);
  }

  @Can(TicketPolicy, 'access')
  @Patch(':id')
  @ApiOperation({ summary: 'Edit a ticket owned by current user' })
  @ApiOkResponse({ description: 'Ticket updated', type: [Ticket] })
  @ApiBadRequestResponse({ description: 'Invalid update payload' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'You cannot edit another user’s ticket' })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateTicketDto
  ) {
    return this.ticketsService.update(id, user, dto);
  }

  @Can(TicketPolicy, 'access')
  @HttpCode(HttpStatus.OK)
  @Post(':id/request-delete')
  @ApiOperation({ summary: 'Request admin to delete a ticket owned by current user' })
  @ApiOkResponse({ description: 'Delete request submitted' })
  @ApiBadRequestResponse({ description: 'Deletion already requested or invalid input' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'You cannot request deletion for another user’s ticket' })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  requestDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
    @Body() dto: RequestDeleteTicketDto
  ) {
    return this.ticketsService.requestDelete(id, user, dto);
  }

  @Can(TicketPolicy, 'softDelete')
  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a ticket (Admin only)' })
  @ApiOkResponse({ description: 'Ticket soft deleted' })
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'Admin access required' })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  softDelete(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.softDelete(id);
  }
}

