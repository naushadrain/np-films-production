CREATE TABLE "testimonial" (
	"id" uuid PRIMARY KEY NOT NULL,
	"attribution" text NOT NULL,
	"quote" text NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL
);
