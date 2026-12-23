-- Free-play saves and login limits. Only adds tables; safe to run twice.
CREATE TABLE IF NOT EXISTS "farm_saves" (
  "user_id" uuid PRIMARY KEY NOT NULL
    CONSTRAINT "farm_saves_user_id_trainer_users_id_fk" REFERENCES "trainer_users"("id") ON DELETE cascade,
  "rev" integer DEFAULT 1 NOT NULL,
  "state" jsonb NOT NULL,
  "imported" boolean NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "rate_limits" (
  "key" text PRIMARY KEY NOT NULL,
  "hits" integer NOT NULL,
  "reset_at" timestamp with time zone NOT NULL
);
