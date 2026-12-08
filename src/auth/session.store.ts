import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import session, { type SessionData } from 'express-session';
import { Session } from './entities/session.entity.js';

const DEFAULT_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

@Injectable()
export class TypeOrmSessionStore extends session.Store {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
  ) {
    super();
  }

  get(
    sid: string,
    callback: (err: unknown, sessionData?: SessionData | null) => void,
  ): void {
    this.sessionRepo
      .findOne({ where: { id: sid } })
      .then(async (row) => {
        if (!row) {
          return callback(null, null);
        }
        if (row.expiresAt <= new Date()) {
          await this.sessionRepo.delete({ id: sid });
          return callback(null, null);
        }

        const data = (row.metadata ?? {
          cookie: { originalMaxAge: DEFAULT_MAX_AGE_MS },
          userId: row.userId,
        }) as unknown as SessionData;
        callback(null, data);
      })
      .catch((err) => callback(err));
  }

  set(
    sid: string,
    sessionData: SessionData,
    callback?: (err?: unknown) => void,
  ): void {
    const userId = sessionData.userId;
    if (!userId) {
      callback?.();
      return;
    }

    const now = new Date();
    const expiresAt = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(
          now.getTime() + (sessionData.cookie?.maxAge ?? DEFAULT_MAX_AGE_MS),
        );

    this.sessionRepo
      .delete({ expiresAt: LessThan(now) })
      .then(() => this.sessionRepo.findOne({ where: { id: sid } }))
      .then((existing) =>
        this.sessionRepo.save({
          id: sid,
          userId,
          createdAt: existing?.createdAt ?? now,
          expiresAt,
          lastActiveAt: now,
          mfa: null,
          metadata: sessionData as unknown as Record<string, unknown>,
        }),
      )
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    this.sessionRepo
      .delete({ id: sid })
      .then(() => callback?.())
      .catch((err) => callback?.(err));
  }

  touch(
    sid: string,
    sessionData: SessionData,
    callback?: () => void,
  ): void {
    const now = new Date();
    const expiresAt = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(
          now.getTime() + (sessionData.cookie?.maxAge ?? DEFAULT_MAX_AGE_MS),
        );

    this.sessionRepo
      .findOne({ where: { id: sid } })
      .then((existing) => {
        if (!existing) return undefined;
        existing.expiresAt = expiresAt;
        existing.lastActiveAt = now;
        existing.metadata = sessionData as unknown as Record<string, unknown>;
        return this.sessionRepo.save(existing);
      })
      .then(() => callback?.())
      .catch(() => callback?.());
  }
}
