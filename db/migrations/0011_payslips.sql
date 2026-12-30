CREATE TABLE "payslip" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"number" serial NOT NULL,
	"name" text NOT NULL,
	"position" text NOT NULL,
	"shifts" jsonb NOT NULL,
	"attachment" jsonb,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_by" text,
	CONSTRAINT "payslip_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payslip_created_by_idx" ON "payslip" USING btree ("created_by");