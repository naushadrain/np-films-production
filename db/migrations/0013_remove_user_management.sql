ALTER TABLE "cms_invitation" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "cms_invitation" CASCADE;--> statement-breakpoint
ALTER TABLE "payslip" DROP CONSTRAINT "payslip_user_id_user_id_fk";
--> statement-breakpoint
DROP INDEX "payslip_user_id_idx";--> statement-breakpoint
ALTER TABLE "payslip" DROP COLUMN "user_id";