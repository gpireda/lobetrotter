CREATE TYPE "status" AS ENUM('PENDING', 'DONE', 'ERROR');--> statement-breakpoint
CREATE TYPE "type" AS ENUM('AUDIO');--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"transcript" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "status" DEFAULT 'PENDING'::"status" NOT NULL,
	"url" text,
	"type" "type" DEFAULT 'AUDIO'::"type" NOT NULL
);
