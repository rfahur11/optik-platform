CREATE TYPE "public"."lab_job_stage" AS ENUM('queued', 'lab_edging', 'qc_passed', 'ready_for_pickup_or_shipped', 'completed', 'on_hold');--> statement-breakpoint
CREATE TABLE "lab_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"order_item_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"job_code" text NOT NULL,
	"stage" "lab_job_stage" DEFAULT 'queued' NOT NULL,
	"assigned_lab_staff_id" uuid,
	"lens_batch_lot" text,
	"qc_checklist" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"tracking_number" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "prescriptions" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_jobs" ADD CONSTRAINT "lab_jobs_assigned_lab_staff_id_users_id_fk" FOREIGN KEY ("assigned_lab_staff_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lab_jobs_tenant_code_idx" ON "lab_jobs" USING btree ("tenant_id","job_code");--> statement-breakpoint
CREATE UNIQUE INDEX "lab_jobs_order_item_idx" ON "lab_jobs" USING btree ("order_item_id");--> statement-breakpoint
CREATE INDEX "lab_jobs_tenant_stage_idx" ON "lab_jobs" USING btree ("tenant_id","stage");