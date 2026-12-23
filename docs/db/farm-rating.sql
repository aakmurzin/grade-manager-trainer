-- Weekly free-play rating. Only adds; safe to run twice. Run after farm-accounts.sql.
ALTER TABLE "trainer_users" ADD COLUMN IF NOT EXISTS "company_name" text;
CREATE UNIQUE INDEX IF NOT EXISTS "trainer_users_company_name_uidx" ON "trainer_users" USING btree (lower("company_name"));
ALTER TABLE "farm_saves" ADD COLUMN IF NOT EXISTS "rated" boolean;
ALTER TABLE "farm_saves" ADD COLUMN IF NOT EXISTS "rated_week" integer;
ALTER TABLE "farm_saves" ADD COLUMN IF NOT EXISTS "rated_points" bigint;
CREATE TABLE IF NOT EXISTS "farm_scores" (
  "user_id" uuid NOT NULL
    CONSTRAINT "farm_scores_user_id_trainer_users_id_fk" REFERENCES "trainer_users"("id") ON DELETE cascade,
  "week" integer NOT NULL,
  "points" bigint NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "farm_scores_user_id_week_pk" PRIMARY KEY ("user_id", "week")
);
CREATE INDEX IF NOT EXISTS "farm_scores_week_points_idx" ON "farm_scores" USING btree ("week", "points");
