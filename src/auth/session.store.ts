import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { AuthenticationStorage, type MfaState, type SessionRecord, type SessionStore } from '@nestjs/authentication';
import { Session } from './entities/session.entity.js';

@Injectable()
export class TypeOrmSessionStore implements SessionStore {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = await this.sessionRepo.findOne({ where: { id } });
    return row ? this.toRecord(row) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.sessionRepo.delete({ expiresAt: LessThan(new Date()) });

    const entity = this.sessionRepo.create({
      id: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastActiveAt: record.lastActiveAt,
      mfa: record.mfa ?? null,
      metadata: record.metadata ?? null,
    });
    await this.sessionRepo.save(entity);
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.sessionRepo
      .createQueryBuilder()
      .update(Session)
      .set({ lastActiveAt })
      .where('id = :id AND lastActiveAt < :lastActiveAt', { id, lastActiveAt })
      .execute();
  }

  async deleteSession(id: string): Promise<boolean> {
    const result = await this.sessionRepo.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.sessionRepo.find({ where: { userId } });
    return rows.map((row) => this.toRecord(row));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.sessionRepo.delete({ userId });
  }

  private toRecord(row: Session): SessionRecord {
    return {
      id: row.id,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      lastActiveAt: row.lastActiveAt,
      ...(row.mfa ? { mfa: row.mfa as MfaState } : {}),
      ...(row.metadata ? { metadata: row.metadata } : {}),
    };
  }
}

