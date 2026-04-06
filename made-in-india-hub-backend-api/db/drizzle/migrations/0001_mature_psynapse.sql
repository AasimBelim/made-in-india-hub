--> statement-breakpoint
ALTER TABLE "categories" DROP CONSTRAINT "categories_image_id_media_library_id_fk";
--> statement-breakpoint
ALTER TABLE "categories" DROP CONSTRAINT "categories_banner_image_id_media_library_id_fk";
--> statement-breakpoint
ALTER TABLE "categories" DROP COLUMN "image_id";--> statement-breakpoint
ALTER TABLE "categories" DROP COLUMN "banner_image_id";--> statement-breakpoint
