CREATE TABLE "mortality_records" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mortality_records_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"animal_id" integer NOT NULL,
	"batch_id" integer,
	"death_date" date NOT NULL,
	"cause_of_death" varchar(255),
	"description" text,
	"autopsy_performed" boolean DEFAULT false NOT NULL,
	"autopsy_findings" text,
	"book_value" numeric(10, 2),
	"insurance_claim" boolean DEFAULT false NOT NULL,
	"insurance_amount" numeric(10, 2),
	"disposal_method" varchar(50),
	"disposal_date" date,
	"disposal_cost" numeric(10, 2),
	"veterinarian" varchar(150),
	"image" varchar(100),
	"status_change_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid,
	CONSTRAINT "mortality_records_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_tenant_id_farms_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."farms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_animal_id_animals_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_status_change_id_animal_status_history_id_fk" FOREIGN KEY ("status_change_id") REFERENCES "public"."animal_status_history"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mortality_records" ADD CONSTRAINT "mortality_records_deleted_by_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "mortality_records_animal_uq" ON "mortality_records" USING btree ("tenant_id","animal_id") WHERE deleted_at is null;--> statement-breakpoint
CREATE INDEX "mortality_records_tenant_date_idx" ON "mortality_records" USING btree ("tenant_id","death_date");