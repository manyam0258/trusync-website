import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { backfillPosts } from './backfillPosts'

/** Videos library, video sections, blog keywords, search text, tag addresses, redirects for renamed categories. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_video_section_source" AS ENUM('link', 'upload');
  CREATE TYPE "public"."enum_pages_blocks_video_section_theme" AS ENUM('light', 'white', 'dark');
  CREATE TYPE "public"."enum__pages_v_blocks_video_section_source" AS ENUM('link', 'upload');
  CREATE TYPE "public"."enum__pages_v_blocks_video_section_theme" AS ENUM('light', 'white', 'dark');
  CREATE TABLE "pages_blocks_video_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"source" "enum_pages_blocks_video_section_source" DEFAULT 'link',
  	"url" varchar,
  	"video_id" integer,
  	"title" varchar,
  	"caption" varchar,
  	"poster_id" integer,
  	"transcript" varchar,
  	"theme" "enum_pages_blocks_video_section_theme" DEFAULT 'light',
  	"anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_video_section" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"intro" varchar,
  	"source" "enum__pages_v_blocks_video_section_source" DEFAULT 'link',
  	"url" varchar,
  	"video_id" integer,
  	"title" varchar,
  	"caption" varchar,
  	"poster_id" integer,
  	"transcript" varchar,
  	"theme" "enum__pages_v_blocks_video_section_theme" DEFAULT 'light',
  	"anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_posts_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "posts_tags" ADD COLUMN "slug" varchar;
  ALTER TABLE "posts" ADD COLUMN "focus_keyword" varchar;
  ALTER TABLE "posts" ADD COLUMN "search_text" varchar;
  ALTER TABLE "_posts_v_version_tags" ADD COLUMN "slug" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_focus_keyword" varchar;
  ALTER TABLE "_posts_v" ADD COLUMN "version_search_text" varchar;
  ALTER TABLE "redirects_rels" ADD COLUMN "categories_id" integer;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "videos_find" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "videos_id" integer;
  ALTER TABLE "pages_blocks_video_section" ADD CONSTRAINT "pages_blocks_video_section_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_video_section" ADD CONSTRAINT "pages_blocks_video_section_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_video_section" ADD CONSTRAINT "pages_blocks_video_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_video_section" ADD CONSTRAINT "_pages_v_blocks_video_section_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_video_section" ADD CONSTRAINT "_pages_v_blocks_video_section_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_video_section" ADD CONSTRAINT "_pages_v_blocks_video_section_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_texts" ADD CONSTRAINT "posts_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_texts" ADD CONSTRAINT "_posts_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_video_section_order_idx" ON "pages_blocks_video_section" USING btree ("_order");
  CREATE INDEX "pages_blocks_video_section_parent_id_idx" ON "pages_blocks_video_section" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_video_section_path_idx" ON "pages_blocks_video_section" USING btree ("_path");
  CREATE INDEX "pages_blocks_video_section_video_idx" ON "pages_blocks_video_section" USING btree ("video_id");
  CREATE INDEX "pages_blocks_video_section_poster_idx" ON "pages_blocks_video_section" USING btree ("poster_id");
  CREATE INDEX "_pages_v_blocks_video_section_order_idx" ON "_pages_v_blocks_video_section" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_video_section_parent_id_idx" ON "_pages_v_blocks_video_section" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_video_section_path_idx" ON "_pages_v_blocks_video_section" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_video_section_video_idx" ON "_pages_v_blocks_video_section" USING btree ("video_id");
  CREATE INDEX "_pages_v_blocks_video_section_poster_idx" ON "_pages_v_blocks_video_section" USING btree ("poster_id");
  CREATE INDEX "posts_texts_order_parent" ON "posts_texts" USING btree ("order","parent_id");
  CREATE INDEX "_posts_v_texts_order_parent" ON "_posts_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "videos_updated_at_idx" ON "videos" USING btree ("updated_at");
  CREATE INDEX "videos_created_at_idx" ON "videos" USING btree ("created_at");
  CREATE UNIQUE INDEX "videos_filename_idx" ON "videos" USING btree ("filename");
  ALTER TABLE "redirects_rels" ADD CONSTRAINT "redirects_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_videos_fk" FOREIGN KEY ("videos_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_tags_slug_idx" ON "posts_tags" USING btree ("slug");
  CREATE INDEX "_posts_v_version_tags_slug_idx" ON "_posts_v_version_tags" USING btree ("slug");
  CREATE INDEX "redirects_rels_categories_id_idx" ON "redirects_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("videos_id");`)
  await backfillPosts(db)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_video_section" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_video_section" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "videos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_video_section" CASCADE;
  DROP TABLE "_pages_v_blocks_video_section" CASCADE;
  DROP TABLE "posts_texts" CASCADE;
  DROP TABLE "_posts_v_texts" CASCADE;
  DROP TABLE "videos" CASCADE;
  ALTER TABLE "redirects_rels" DROP CONSTRAINT "redirects_rels_categories_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_videos_fk";
  
  DROP INDEX "posts_tags_slug_idx";
  DROP INDEX "_posts_v_version_tags_slug_idx";
  DROP INDEX "redirects_rels_categories_id_idx";
  DROP INDEX "payload_locked_documents_rels_videos_id_idx";
  ALTER TABLE "posts_tags" DROP COLUMN "slug";
  ALTER TABLE "posts" DROP COLUMN "focus_keyword";
  ALTER TABLE "posts" DROP COLUMN "search_text";
  ALTER TABLE "_posts_v_version_tags" DROP COLUMN "slug";
  ALTER TABLE "_posts_v" DROP COLUMN "version_focus_keyword";
  ALTER TABLE "_posts_v" DROP COLUMN "version_search_text";
  ALTER TABLE "redirects_rels" DROP COLUMN "categories_id";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "videos_find";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "videos_id";
  DROP TYPE "public"."enum_pages_blocks_video_section_source";
  DROP TYPE "public"."enum_pages_blocks_video_section_theme";
  DROP TYPE "public"."enum__pages_v_blocks_video_section_source";
  DROP TYPE "public"."enum__pages_v_blocks_video_section_theme";`)
}
