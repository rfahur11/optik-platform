ALTER TYPE "public"."user_role" ADD VALUE 'lab_staff' BEFORE 'tenant_admin';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenant_username_idx" ON "users" USING btree ("tenant_id","username");