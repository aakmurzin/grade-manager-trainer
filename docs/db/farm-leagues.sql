-- Leagues of the weekly rating. Only adds; safe to run twice. Run after farm-rating.sql.
ALTER TABLE "farm_scores" ADD COLUMN IF NOT EXISTS "league" integer;
CREATE INDEX IF NOT EXISTS "farm_scores_week_league_points_idx" ON "farm_scores" USING btree ("week", "league", "points");
