CREATE TABLE "website_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"revision" integer NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"location" text NOT NULL,
	"email" text NOT NULL,
	"usa_phone" text NOT NULL,
	"nepal_phone" text NOT NULL,
	"business_hours" text NOT NULL,
	"home_title" text NOT NULL,
	"home_description" text NOT NULL,
	CONSTRAINT "website_settings_singleton" CHECK ("website_settings"."id" = 1)
);
