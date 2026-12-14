CREATE TABLE "home_slide" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"image_url" text NOT NULL,
	"image_alt" text DEFAULT '' NOT NULL,
	"label" text NOT NULL,
	"kicker" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"title_accent" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"cta_label" text DEFAULT '' NOT NULL,
	"cta_href" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE INDEX "home_slide_order_idx" ON "home_slide" USING btree ("published","position");--> statement-breakpoint
INSERT INTO "home_slide" ("image_url", "image_alt", "label", "kicker", "title", "title_accent", "description", "cta_label", "cta_href", "position") VALUES
('/home/arati-rabin.webp', 'Rabin kissing Arati on the forehead', 'Arati & Rabin', 'Dallas, Texas — Photography & Cinematography', 'Stories that', 'live forever.', 'Capturing the moments you feel, the people you love, and the memories you never want to forget.', 'Explore Our Work', '/portfolio', 0),
('/home/couple.jpg', 'Two people leaning together in a field at sunset', 'Engagements', 'Dallas, Texas — Photography & Cinematography', 'Stories that', 'live forever.', 'Capturing the moments you feel, the people you love, and the memories you never want to forget.', 'Explore Our Work', '/portfolio', 1),
('/home/vows.jpg', 'A close view of two hands meeting during a wedding ceremony', 'Ceremony details', 'Dallas, Texas — Photography & Cinematography', 'Stories that', 'live forever.', 'Capturing the moments you feel, the people you love, and the memories you never want to forget.', 'Explore Our Work', '/portfolio', 2);
