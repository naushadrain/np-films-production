CREATE TABLE "client_request" (
	"id" uuid PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"answers" jsonb NOT NULL,
	"consent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"notified_at" timestamp with time zone,
	CONSTRAINT "client_request_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE INDEX "client_request_kind_received_idx" ON "client_request" USING btree ("kind","consent_at");