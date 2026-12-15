CREATE TABLE "journal_story" (
	"slug" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"intro" text NOT NULL,
	"frame" text NOT NULL,
	"service" text NOT NULL,
	"date" date NOT NULL,
	"sections" jsonb NOT NULL,
	"published" boolean DEFAULT false NOT NULL
);

--> statement-breakpoint
INSERT INTO "journal_story" (slug, title, category, frame, date, service, intro, sections, published) VALUES
('building-a-wedding-photo-timeline', 'Making room for photographs on your wedding day', 'Wedding planning', 'embrace', '2026-12-08', 'wedding-photography', 'Build a timeline around people and light before filling in the minutes.', '[["Begin with the fixed moments","Write down the ceremony start, dinner service, and any venue access limits. Work outward from those points. Walking between rooms and gathering family members both need space on the timeline."],["Make the group list personal","List names alongside each grouping. Ask someone who knows both families to help gather people, and photograph guests with mobility or time constraints first."],["Leave a quiet interval","Choose one moment when you can step away together. Tell the coordinator where you will be and leave a little room before the next scheduled event."]]', true),
('preparing-for-a-portrait-session', 'What to bring to a portrait session', 'Photography tips', 'portrait', '2026-12-08', 'portrait-photography', 'A few familiar things can make the time in front of the camera feel more natural.', '[["Start with where the image will live","A close profile portrait asks different things of a photograph than a print for the wall. Share your intended use so there is room for the right crop."],["Pack for comfort","Choose clothes you have worn before. Sit and move in them before the session. A second texture or layer can change the feeling of a frame without a full change of outfit."],["Bring a point of reference","One picture, object, or piece of clothing can help describe the mood you want. Talk about the detail that matters to you, whether it is the light, color, or expression."]]', true);
