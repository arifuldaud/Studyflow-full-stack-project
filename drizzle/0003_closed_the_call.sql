ALTER TABLE "users" ADD COLUMN "focus_minutes" integer DEFAULT 25 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "short_break_minutes" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "long_break_minutes" integer DEFAULT 15 NOT NULL;