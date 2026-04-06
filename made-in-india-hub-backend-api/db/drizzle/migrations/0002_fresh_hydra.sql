ALTER TABLE "store_users" ADD COLUMN "role_id" integer;

UPDATE "store_users"
SET "role_id" = (
    SELECT "id" FROM "roles" WHERE "role_name" = 'user' LIMIT 1
);

ALTER TABLE "store_users" ALTER COLUMN "role_id" SET NOT NULL;

ALTER TABLE "store_users" ADD CONSTRAINT "store_users_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_users" DROP COLUMN "role";