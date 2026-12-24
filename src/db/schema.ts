import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  bigserial,
  primaryKey,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { FarmState } from '@/game/farm/engine';

/** HANDOFF §4 — trainer schema (Neon / Postgres). */

export const trainerUsers = pgTable(
  'trainer_users',
  {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  gradeUserId: text('grade_user_id'),
  managerLevel: text('manager_level').notNull().default('trainee'),
  /** Shown to everyone in the free-play rating; players choose it themselves. */
  companyName: text('company_name'),
  /** When the player agreed to marketing emails; null means do not send any. */
  marketingConsentAt: timestamp('marketing_consent_at', { withTimezone: true }),
  /** When the player last answered about them in the game or the profile, so the game asks only once. */
  marketingAskedAt: timestamp('marketing_asked_at', { withTimezone: true }),
  /** When the player took the company off the city map; null means neighbours can see and visit it. */
  cityHiddenAt: timestamp('city_hidden_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('trainer_users_company_name_uidx').on(sql`lower(${t.companyName})`)],
);

/** One free-play company per account; see app/api/farm. */
export const farmSaves = pgTable('farm_saves', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => trainerUsers.id, { onDelete: 'cascade' }),
  /** Grows with every write; a writer has to name the one it saw. */
  rev: integer('rev').notNull().default(1),
  state: jsonb('state').$type<FarmState>().notNull(),
  /** Grew in a browser before sign-up, so its past was never replayed by the server. */
  imported: boolean('imported').notNull(),
  /** Competes in the weekly rating, from `ratedWeek` on and above `ratedPoints`. Null: not decided yet. */
  rated: boolean('rated'),
  ratedWeek: integer('rated_week'),
  ratedPoints: bigint('rated_points', { mode: 'number' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/** Rating points of an account by week, see game/farm/rating.ts. */
export const farmScores = pgTable(
  'farm_scores',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => trainerUsers.id, { onDelete: 'cascade' }),
    week: integer('week').notNull(),
    points: bigint('points', { mode: 'number' }).notNull(),
    /** Set with the first points of the week and kept to its end. */
    league: integer('league'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.week] }),
    index('farm_scores_week_points_idx').on(t.week, t.points),
    index('farm_scores_week_league_points_idx').on(t.week, t.league, t.points),
  ],
);

/** Attempts per hashed address or email, see lib/rateLimit.ts. */
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  hits: integer('hits').notNull(),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
});

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => trainerUsers.id),
  companyType: text('company_type').notNull(),
  format: text('format').notNull(),
  speedSelected: integer('speed_selected'),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  finalBudget: numeric('final_budget'),
  bankrupt: boolean('bankrupt').default(false).notNull(),
});

export const decisionLog = pgTable('decision_log', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => sessions.id),
  week: integer('week').notNull(),
  eventType: text('event_type').notNull(),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const managerReports = pgTable(
  'manager_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id),
    scores: jsonb('scores').notNull(),
    archetype: text('archetype'),
    flaggedMoments: jsonb('flagged_moments').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('manager_reports_session_uidx').on(t.sessionId)],
);
