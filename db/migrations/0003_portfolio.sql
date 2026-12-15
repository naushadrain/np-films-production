CREATE TABLE "portfolio_project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	CONSTRAINT "portfolio_project_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX "portfolio_project_order_idx" ON "portfolio_project" USING btree ("published","position");
--> statement-breakpoint
INSERT INTO "portfolio_project" ("slug", "title", "category", "summary", "images", "position") VALUES
('the-last-light', 'The last light', 'weddings', 'A wide view establishes the space before closer frames move to hands and expressions. This wedding study explores how a sequence can hold both scale and intimacy.', '[{"url":"/home/ceremony.jpg","alt":"Newlyweds walking through the surf beneath a sunset sky"},{"url":"/home/vows.jpg","alt":"A close view of two hands meeting during a wedding ceremony"},{"url":"/home/embrace.jpg","alt":"A newlywed couple in embroidered wedding attire"}]'::jsonb, 0),
('just-the-two-of-us', 'Just the two of us', 'engagements', 'Warm light separates the two figures from the field. Their shared posture does most of the storytelling, leaving the landscape quiet around them.', '[{"url":"/home/couple.jpg","alt":"Two people leaning together in a field at sunset"}]'::jsonb, 1),
('an-open-smile', 'An open smile', 'portraits', 'Soft light keeps the attention on the expression. The close crop lets a small shift in the eyes carry the picture.', '[{"url":"/home/portrait.jpg","alt":"A smiling woman in soft natural light"}]'::jsonb, 2),
('a-place-at-the-table', 'A place at the table', 'events', 'A reception table and an empty aisle introduce a celebration through its details. Both frames use repetition to draw the eye into the scene.', '[{"url":"/home/gathering.jpg","alt":"Flower arrangements and desserts on a reception table"},{"url":"/home/dancing.jpg","alt":"A flower-lined ceremony aisle overlooking the sea"}]'::jsonb, 3),
('at-your-side', 'At your side', 'weddings', 'An overhead composition and a close portrait offer two ways to picture closeness. The change in distance gives the sequence its rhythm.', '[{"url":"/home/bouquet.jpg","alt":"A couple lying together on a wedding dress scattered with leaves"},{"url":"/home/embrace.jpg","alt":"A newlywed couple in embroidered wedding attire"}]'::jsonb, 4)
ON CONFLICT ("slug") DO NOTHING;
