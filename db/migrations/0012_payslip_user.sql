ALTER TABLE "payslip" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "payslip" ADD CONSTRAINT "payslip_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payslip_user_id_idx" ON "payslip" USING btree ("user_id");