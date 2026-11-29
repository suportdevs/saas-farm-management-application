CREATE TABLE "stocks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stocks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"tenant_id" uuid NOT NULL,
	"product_size_id" integer NOT NULL,
	"model" integer NOT NULL, # Purchase = 1001, Finish Receive = 2001, Sales = 3001 etc.
	"model_id" integer NOT NULL, # Purchase item Id = 25, Finish Receive Item Id = 2224, Sales Delivery Item Id = 35 etc.
	"location_type" integer NOT NULL, # Warehouse = 1, Shed = 2, Factory = 3 etc.
	"location_id" integer NOT NULL, # Warehouse Id = 11, Shed Id = 2, Factory Id = 8 etc.
	"stock_type" integer NOT NULL, # In = 1, Out = 2,
	"quantity" numeric(12, 2) NOT NULL,
	"weight" numeric(12, 2) NOT NULL,
	"rate" numeric(12, 2) NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"remain_qty" numeric(12, 2) NOT NULL,
	"remain_rate" numeric(12, 2) NOT NULL,
	"remain_price" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid,
	CONSTRAINT "stocks_key_unique" UNIQUE("key")
);

CREATE TABLE "stock_summary" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stocks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"tenant_id" uuid NOT NULL,
	"product_size_id" integer NOT NULL,
	"model" integer NOT NULL, # Purchase = 1001, Finish Receive = 2001, Sales = 3001 etc.
	"model_id" integer NOT NULL, # Purchase item Id = 25, Finish Receive Item Id = 2224, Sales Delivery Item Id = 35 etc.
	"location_type" integer NOT NULL, # Warehouse = 1, Shed = 2, Factory = 3 etc.
	"location_id" integer NOT NULL, # Warehouse Id = 11, Shed Id = 2, Factory Id = 8 etc.
	"stock_type" integer NOT NULL, # In = 1, Out = 2,
	"quantity" numeric(12, 2) NOT NULL,
	"weight" numeric(12, 2) NOT NULL,
	"rate" numeric(12, 2) NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"remain_qty" numeric(12, 2) NOT NULL,
	"remain_rate" numeric(12, 2) NOT NULL,
	"remain_price" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid,
	CONSTRAINT "stocks_key_unique" UNIQUE("key")
);
