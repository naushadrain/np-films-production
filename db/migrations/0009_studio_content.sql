CREATE TABLE "cinematic_film" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "cinematic_film_key_unique" UNIQUE("key"),
	CONSTRAINT "cinematic_film_kind" CHECK (("cinematic_film"."data"->>'kind') IS NOT DISTINCT FROM 'film')
);
--> statement-breakpoint
CREATE TABLE "experience_step" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "experience_step_key_unique" UNIQUE("key"),
	CONSTRAINT "experience_step_kind" CHECK (("experience_step"."data"->>'kind') IS NOT DISTINCT FROM 'step')
);
--> statement-breakpoint
CREATE TABLE "footer_link" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "footer_link_key_unique" UNIQUE("key"),
	CONSTRAINT "footer_link_kind" CHECK (("footer_link"."data"->>'kind') IS NOT DISTINCT FROM 'footer')
);
--> statement-breakpoint
CREATE TABLE "header_link" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "header_link_key_unique" UNIQUE("key"),
	CONSTRAINT "header_link_kind" CHECK (("header_link"."data"->>'kind') IS NOT DISTINCT FROM 'header')
);
--> statement-breakpoint
CREATE TABLE "media_asset" (
	"url" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"bytes" integer NOT NULL,
	"folder" text NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photo_gallery" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "photo_gallery_key_unique" UNIQUE("key"),
	CONSTRAINT "photo_gallery_kind" CHECK (("photo_gallery"."data"->>'kind') IS NOT DISTINCT FROM 'gallery')
);
--> statement-breakpoint
CREATE TABLE "seo_page" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "seo_page_key_unique" UNIQUE("key"),
	CONSTRAINT "seo_page_kind" CHECK (("seo_page"."data"->>'kind') IS NOT DISTINCT FROM 'seo')
);
--> statement-breakpoint
CREATE TABLE "studio_package" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "studio_package_key_unique" UNIQUE("key"),
	CONSTRAINT "studio_package_kind" CHECK (("studio_package"."data"->>'kind') IS NOT DISTINCT FROM 'package')
);
--> statement-breakpoint
CREATE TABLE "studio_question" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "studio_question_key_unique" UNIQUE("key"),
	CONSTRAINT "studio_question_kind" CHECK (("studio_question"."data"->>'kind') IS NOT DISTINCT FROM 'faq')
);
--> statement-breakpoint
CREATE TABLE "studio_service" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"data" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "studio_service_key_unique" UNIQUE("key"),
	CONSTRAINT "studio_service_kind" CHECK (("studio_service"."data"->>'kind') IS NOT DISTINCT FROM 'service')
);
--> statement-breakpoint
CREATE INDEX "cinematic_film_listing" ON "cinematic_film" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "experience_step_listing" ON "experience_step" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "footer_link_listing" ON "footer_link" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "header_link_listing" ON "header_link" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "photo_gallery_listing" ON "photo_gallery" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "seo_page_listing" ON "seo_page" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "studio_package_listing" ON "studio_package" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "studio_question_listing" ON "studio_question" USING btree ("published","position");--> statement-breakpoint
CREATE INDEX "studio_service_listing" ON "studio_service" USING btree ("published","position");
--> statement-breakpoint
INSERT INTO "studio_service" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000001', 'wedding-photography', '{"kind":"service","title":"Wedding Photography","slug":"wedding-photography","category":"weddings","image":"/home/embrace.jpg","heading":"Your love story, beautifully preserved.","intro":"There is a whole day around the vows. We make room for the people getting you ready, the first look, and the last dance.","question":"How much of the wedding should we cover?","answer":"Build a timeline around the first and last moments you want photographed. Bring it to the consultation to discuss coverage options.","cta":"Plan Your Wedding Photography","chapters":[["Before the ceremony","Start with the people and traditions you want remembered. Set aside a quiet place for getting ready and decide whether a private first look feels right."],["Vows and family portraits","We plan ceremony sightlines and a short family group list ahead of time so the people you love can spend more of the day with you."],["The two of you","Step away together for a few portraits. A walk and a little direction leave room for a look or a laugh that belongs to you."],["The reception and beyond","Choose coverage around entrances, speeches, dances, and the moments between them. Review the edit, delivery format, and coverage window in your proposal."]]}', 10, true),
('00000000-0000-4000-8000-000000000002', 'engagement-photography', '{"kind":"service","title":"Engagement Photography","slug":"engagement-photography","category":"engagements","image":"/home/couple.jpg","heading":"The beginning of forever.","intro":"Take an ordinary evening together and turn it into a set of photographs that feels like the two of you.","question":"Can we bring a location idea?","answer":"Yes. Share what draws you to the place, the time you picture being there, and any access requirements.","cta":"Book an Engagement Session","chapters":[["Choose a place with meaning","Think about a favorite walking route or an indoor space with good window light. Check access, permission, and a weather alternative before choosing."],["Dress for movement","Choose clothes you can sit, walk, and hold each other in. Bring a layer for changes in light or temperature."],["Ease into the session","Start with a walk. Simple prompts give your hands something to do and leave space for candid expressions."]]}', 20, true),
('00000000-0000-4000-8000-000000000003', 'portrait-photography', '{"kind":"service","title":"Portrait Photography","slug":"portrait-photography","category":"portraits","image":"/home/portrait.jpg","heading":"Authentic portraits. Timeless impressions.","intro":"A portrait begins with a conversation about how you want to be seen.","question":"Should I choose an indoor or outdoor session?","answer":"Indoor settings offer consistency. Outdoor sessions can bring movement and a sense of place. Discuss light, weather, privacy, and access before deciding.","cta":"Book Your Portrait Session","chapters":[["Individual and lifestyle portraits","A familiar room, an outdoor setting, or the tools of your craft can say as much as a pose. Choose the setting around your story."],["Creative direction","Share colors, textures, and references that feel like you. We consider light and framing before adding movement and expression."],["Prepare for the session","Bring comfortable clothing options and explain where the photographs will appear. Intended use helps shape composition and the package discussion."]]}', 30, true),
('00000000-0000-4000-8000-000000000004', 'event-photography', '{"kind":"service","title":"Event Photography","slug":"event-photography","category":"events","image":"/home/gathering.jpg","heading":"Every celebration has a story.","intro":"A table before the guests arrive. A familiar face across the room. Documentary coverage connects the details to the people who give them meaning.","question":"What should an event quote request include?","answer":"Share the date, venue, guest estimate, schedule, and how you intend to use the finished photographs.","cta":"Request an Event Quote","chapters":[["Define the occasion","Tell us about the celebration, audience, traditions, and any restrictions on photography. The consultation establishes whether the event is a fit."],["Coordinate the timeline","Identify a point of contact, key arrivals, speeches, performances, and group photographs. Include venue access and lighting information."],["Choose the coverage","Prioritize the people and turning points you want documented. A tailored quote can then address the coverage window and intended use."]]}', 40, true),
('00000000-0000-4000-8000-000000000005', 'wedding-cinematography', '{"kind":"service","title":"Wedding Cinematography","slug":"wedding-cinematography","category":"weddings","image":"/home/vows.jpg","heading":"Relive the moments. Feel the story.","intro":"Voices, gestures, and the rhythm of the celebration shape a wedding film long after the room falls quiet.","question":"Can we request a particular speech?","answer":"Yes. Tell the studio who will speak, when it happens, and whether the venue has a sound system. Confirm the recording and edit in your proposal.","cta":"Book Your Wedding Film","chapters":[["The story and its sound","Identify the vows, readings, and speeches you want recorded. Discuss microphone placement, venue sound connections, and recording permission in advance."],["The edit","A highlight edit distills a day into a shorter story. Picture selection, pacing, sound mixing, and consistent color grading guide the finished piece."],["Coverage and delivery","Agree on film length, format, delivery method, and coverage in writing. Ask about full ceremony edits or aerial footage if important to you. Availability, venue approval, and flight restrictions must be confirmed."]]}', 50, true);

--> statement-breakpoint
INSERT INTO "cinematic_film" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000006', 'a-closer-look', '{"kind":"film","title":"A closer look","slug":"a-closer-look","story":"Hands, embroidered fabric, and a quiet embrace give this silent motion study its rhythm.","poster":"/home/vows.jpg","video":"/home/wedding-study.mp4","gallery":"at-your-side"}', 10, true),
('00000000-0000-4000-8000-000000000007', 'into-the-evening', '{"kind":"film","title":"Into the evening","slug":"into-the-evening","story":"From an open aisle to the water at sunset, the edit moves from anticipation to stillness.","poster":"/home/ceremony.jpg","video":"/home/evening-study.mp4","gallery":"the-last-light"}', 20, true);

--> statement-breakpoint
INSERT INTO "studio_package" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000014', 'wedding photography', '{"kind":"package","title":"Wedding photography","focus":"Ceremony, family groups, and portraits","price":"Request a Quote"}', 10, true),
('00000000-0000-4000-8000-000000000015', 'wedding cinematography', '{"kind":"package","title":"Wedding cinematography","focus":"Voices, movement, and the edit","price":"Request a Quote"}', 20, true),
('00000000-0000-4000-8000-000000000016', 'photography and film', '{"kind":"package","title":"Photography and film","focus":"Coordinated still and moving coverage","price":"Request a Quote"}', 30, true),
('00000000-0000-4000-8000-000000000017', 'engagement photography', '{"kind":"package","title":"Engagement photography","focus":"Location and time together","price":"Request a Quote"}', 40, true),
('00000000-0000-4000-8000-000000000018', 'portrait photography', '{"kind":"package","title":"Portrait photography","focus":"Setting, styling, and image use","price":"Request a Quote"}', 50, true),
('00000000-0000-4000-8000-000000000019', 'event photography', '{"kind":"package","title":"Event photography","focus":"Schedule, key guests, and venue","price":"Request a Quote"}', 60, true),
('00000000-0000-4000-8000-000000000020', 'custom coverage', '{"kind":"package","title":"Custom coverage","focus":"A brief built around your priorities","price":"Request a Quote"}', 70, true);

--> statement-breakpoint
INSERT INTO "experience_step" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000008', 'initial consultation', '{"kind":"step","title":"Initial consultation","description":"Tell us who is involved, what you are celebrating, and which photographs or sounds you want to take away."}', 10, true),
('00000000-0000-4000-8000-000000000009', 'planning', '{"kind":"step","title":"Planning","description":"Compare settings, light, visual references, access needs, and a timeline that fits the day."}', 20, true),
('00000000-0000-4000-8000-000000000010', 'preparation', '{"kind":"step","title":"Preparation","description":"Bring clothing options, a list of important people, and a contact for the venue. Confirm the meeting point and a weather alternative."}', 30, true),
('00000000-0000-4000-8000-000000000011', 'photography and filming', '{"kind":"step","title":"Photography and filming","description":"We start with simple direction, then leave room for conversation, movement, and the unexpected."}', 40, true),
('00000000-0000-4000-8000-000000000012', 'editing', '{"kind":"step","title":"Editing","description":"Selection brings the story into focus. Color, composition, and film pacing connect individual moments into a collection."}', 50, true),
('00000000-0000-4000-8000-000000000013', 'final delivery', '{"kind":"step","title":"Final delivery","description":"Review the delivery format, usage permissions, timing, and any revisions in your agreed package. Use the contact page for questions about your collection."}', 60, true);

--> statement-breakpoint
INSERT INTO "header_link" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000021', '/', '{"kind":"header","title":"Home","href":"/"}', 10, true),
('00000000-0000-4000-8000-000000000022', '/services', '{"kind":"header","title":"Services","href":"/services"}', 20, true),
('00000000-0000-4000-8000-000000000023', '/portfolio', '{"kind":"header","title":"Portfolio","href":"/portfolio"}', 30, true),
('00000000-0000-4000-8000-000000000024', '/films', '{"kind":"header","title":"Films","href":"/films"}', 40, true),
('00000000-0000-4000-8000-000000000025', '/experience', '{"kind":"header","title":"Experience","href":"/experience"}', 50, true),
('00000000-0000-4000-8000-000000000026', '/packages', '{"kind":"header","title":"Packages","href":"/packages"}', 60, true),
('00000000-0000-4000-8000-000000000027', '/about', '{"kind":"header","title":"About","href":"/about"}', 70, true),
('00000000-0000-4000-8000-000000000028', '/contact', '{"kind":"header","title":"Contact","href":"/contact"}', 80, true);

--> statement-breakpoint
INSERT INTO "footer_link" ("id","key","data","position","published") VALUES
('00000000-0000-4000-8000-000000000029', '/', '{"kind":"footer","title":"Home","href":"/","group":"Explore"}', 10, true),
('00000000-0000-4000-8000-000000000030', '/services', '{"kind":"footer","title":"Services","href":"/services","group":"Explore"}', 20, true),
('00000000-0000-4000-8000-000000000031', '/portfolio', '{"kind":"footer","title":"Portfolio","href":"/portfolio","group":"Explore"}', 30, true),
('00000000-0000-4000-8000-000000000032', '/films', '{"kind":"footer","title":"Films","href":"/films","group":"Explore"}', 40, true),
('00000000-0000-4000-8000-000000000033', '/experience', '{"kind":"footer","title":"Experience","href":"/experience","group":"Explore"}', 50, true),
('00000000-0000-4000-8000-000000000034', '/packages', '{"kind":"footer","title":"Packages","href":"/packages","group":"Explore"}', 60, true),
('00000000-0000-4000-8000-000000000035', '/about', '{"kind":"footer","title":"About","href":"/about","group":"Explore"}', 70, true),
('00000000-0000-4000-8000-000000000036', '/contact', '{"kind":"footer","title":"Contact","href":"/contact","group":"Explore"}', 80, true),
('00000000-0000-4000-8000-000000000037', '/journal', '{"kind":"footer","title":"Journal","href":"/journal","group":"Explore"}', 90, true),
('00000000-0000-4000-8000-000000000038', '/faq', '{"kind":"footer","title":"FAQ","href":"/faq","group":"Explore"}', 100, true),
('00000000-0000-4000-8000-000000000039', '/privacy-policy', '{"kind":"footer","title":"Privacy Policy","href":"/privacy-policy","group":"Legal"}', 110, true),
('00000000-0000-4000-8000-000000000040', '/terms-and-conditions', '{"kind":"footer","title":"Terms & Conditions","href":"/terms-and-conditions","group":"Legal"}', 120, true),
('00000000-0000-4000-8000-000000000041', '/cancellation-policy', '{"kind":"footer","title":"Cancellation Policy","href":"/cancellation-policy","group":"Legal"}', 130, true);
