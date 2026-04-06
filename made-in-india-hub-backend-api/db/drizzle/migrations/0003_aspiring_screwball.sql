ALTER TABLE "stores" DROP CONSTRAINT "stores_owner_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "stores" DROP COLUMN "owner_user_id";