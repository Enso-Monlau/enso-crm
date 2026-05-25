CREATE TABLE "centers" (
  "id" bigint PRIMARY KEY,
  "name" varchar(30) NOT NULL,
  "address" varchar(100) NOT NULL,
  "cif" varchar(9) NOT NULL,
  "center_code" varchar(8) NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "countries" (
  "id" bigint PRIMARY KEY,
  "name" varchar(100) UNIQUE NOT NULL,
  "iso_code" varchar(10) UNIQUE NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "provinces" (
  "id" bigint PRIMARY KEY,
  "name" varchar(100) NOT NULL,
  "country_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "cities" (
  "id" bigint PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  "province_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "training_areas" (
  "id" bigint PRIMARY KEY,
  "name" varchar(50) NOT NULL,
  "description" varchar(200),
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "courses" (
  "id" bigint PRIMARY KEY,
  "name" varchar(150) NOT NULL,
  "description" varchar(200),
  "training_area_id" bigint NOT NULL,
  "center_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0),
  "code" varchar(10),
  "study_type" varchar(10) NOT NULL
);

CREATE TABLE "document_types" (
  "id" bigint PRIMARY KEY,
  "name" varchar(100) NOT NULL,
  "abbreviation" varchar(20) NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "roles" (
  "id" bigint PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  "guard_name" varchar(255) NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "description" varchar(255)
);

CREATE TABLE "users" (
  "id" bigint PRIMARY KEY,
  "password" varchar(255) NOT NULL,
  "status" varchar(20) NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0),
  "locale" varchar(2) NOT NULL,
  "two_factor_secret" text,
  "two_factor_recovery_codes" text,
  "two_factor_confirmed_at" timestamp(0),
  "identifier" varchar(4) UNIQUE,
  "alexia_guid_persona" uuid UNIQUE
);

CREATE TABLE "emails" (
  "id" bigint PRIMARY KEY,
  "user_id" bigint NOT NULL,
  "email" text NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "email_hash" varchar(64) UNIQUE
);

CREATE TABLE "users_data" (
  "id" bigint PRIMARY KEY,
  "name" varchar(50) NOT NULL,
  "last_name_1" varchar(50) NOT NULL,
  "last_name_2" varchar(50),
  "birthdate" date NOT NULL,
  "dni" text UNIQUE,
  "address" varchar(255),
  "postal_code" text,
  "social_security" text,
  "health_card" text,
  "phone_number" text,
  "user_id" bigint NOT NULL,
  "city_id" bigint NOT NULL,
  "document_type_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0),
  "identification" varchar(64),
  "lat" text,
  "lon" text,
  "social_security_path" varchar(255),
  "passport" text,
  "nie" text,
  "fct_situation" varchar(255) NOT NULL,
  "idalu" varchar(255),
  "genre" varchar(1),
  "social_security_search" varchar(255),
  "fct_suitable" boolean NOT NULL DEFAULT true
);

CREATE TABLE "users_courses" (
  "id" bigint PRIMARY KEY,
  "academic_course" varchar(10) NOT NULL,
  "user_id" bigint NOT NULL,
  "course_id" bigint NOT NULL,
  "role_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0),
  "year_level" integer,
  "is_withdrawn" boolean
);

CREATE TABLE "enso_roles" (
  "id" bigint PRIMARY KEY,
  "name" varchar(50) NOT NULL,
  "description" varchar(255),
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_users" (
  "id" bigint PRIMARY KEY,
  "external_user_id" bigint,
  "source" varchar(50) NOT NULL CHECK (source == 'local' || source == 'AD'),
  "email" text UNIQUE,
  "password" varchar(255),
  "name" varchar(50),
  "last_name_1" varchar(50),
  "last_name_2" varchar(50),
  "dni" text UNIQUE,
  "phone_number" text,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "enso_relation_types" (
  "id" bigint PRIMARY KEY,
  "type" varchar(50)
);

CREATE TABLE "enso_family_student" (
  "student_id" bigint NOT NULL,
  "family_id" bigint NOT NULL,
  "relationship_type_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_games" (
  "id" bigint PRIMARY KEY,
  "name" varchar(255) UNIQUE NOT NULL,
  "description" text NOT NULL,
  "path" text NOT NULL,
  "slug" varchar(255),
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_collections" (
  "id" bigint PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  "description" text,
  "due_date" timestamp(0),
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "enso_collections_groups" (
  "id" bigint PRIMARY KEY,
  "collection_id" bigint NOT NULL,
  "group_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_collections_games" (
  "id" bigint PRIMARY KEY,
  "collection_id" bigint NOT NULL,
  "game_id" bigint NOT NULL,
  "min_errors" integer,
  "max_errors" integer,
  "min_time" integer,
  "max_time" integer,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_games_sessions" (
  "id" bigint PRIMARY KEY,
  "collection_game_id" bigint NOT NULL,
  "student_id" bigint NOT NULL,
  "data" json,
  "is_valid" bool,
  "played_at" timestamp(0)
);

CREATE TABLE "enso_files" (
  "id" bigint PRIMARY KEY,
  "owner_id" bigint NOT NULL,
  "name" varchar(255) NOT NULL,
  "path" text NOT NULL,
  "table_name" varchar(100),
  "fk_id" bigint,
  "type" varchar(50),
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "enso_sop_tracking" (
  "id" bigint PRIMARY KEY,
  "student_id" bigint NOT NULL,
  "tracking_date" timestamp(0),
  "notes" text,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "enso_messages" (
  "id" bigint PRIMARY KEY,
  "sender_id" bigint NOT NULL,
  "subject_message" text,
  "body" text,
  "sent_at" timestamp(0),
  "delete_at" timestamp(0)
);

CREATE TABLE "enso_recipient_types" (
  "id" bigint PRIMARY KEY,
  "name" text NOT NULL
);

CREATE TABLE "enso_messages_recipients" (
  "recipient_id" bigint,
  "message_id" bigint,
  "recipient_type_id" bigint,
  PRIMARY KEY ("recipient_id", "message_id", "recipient_type_id")
);

CREATE TABLE "enso_tags" (
  "id" bigint PRIMARY KEY,
  "name" varchar(50) NOT NULL,
  "color" varchar(7) NOT NULL DEFAULT '#5d44a6',
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_tag_relations" (
  "id" bigint PRIMARY KEY,
  "tag_id" bigint NOT NULL,
  "table_name" varchar(50) NOT NULL,
  "fk_id" bigint NOT NULL
);

CREATE TABLE "enso_appointments" (
  "id" bigint PRIMARY KEY,
  "title" varchar(50) NOT NULL,
  "start_time" timestamp(0) NOT NULL,
  "end_time" timestamp(0) NOT NULL,
  "outlook_event_id" text,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_appt_user" (
  "appt_id" bigint,
  "user_id" bigint,
  PRIMARY KEY ("appt_id", "user_id")
);

CREATE TABLE "enso_slugs" (
  "id" bigint PRIMARY KEY,
  "slug" varchar(100) UNIQUE NOT NULL,
  "description" varchar(255),
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_slugs_roles" (
  "role_id" bigint NOT NULL,
  "slug_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  PRIMARY KEY ("role_id", "slug_id")
);

CREATE TABLE "enso_roles_assignations" (
  "id" bigint PRIMARY KEY,
  "role_id" bigint NOT NULL,
  "enso_user_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "ad_groups" (
  "id" bigint PRIMARY KEY,
  "azure_group_id" varchar(255) UNIQUE NOT NULL,
  "name" varchar(100) NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_users_groups" (
  "user_id" bigint NOT NULL,
  "group_id" bigint NOT NULL,
  "teacher_id" bigint,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  PRIMARY KEY ("user_id", "group_id")
);

CREATE TABLE "enso_groups" (
  "id" bigint PRIMARY KEY,
  "name" varchar(100) NOT NULL,
  "description" varchar(255),
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  "deleted_at" timestamp(0)
);

CREATE TABLE "enso_groups_ad" (
  "enso_group_id" bigint NOT NULL,
  "ad_group_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0),
  PRIMARY KEY ("enso_group_id", "ad_group_id")
);

CREATE TABLE "enso_student_moods" (
  "id" bigint PRIMARY KEY,
  "student_id" bigint NOT NULL,
  "mood" varchar(10) NOT NULL,
  "date" date NOT NULL,
  "created_at" timestamp(0)
);

CREATE TABLE "enso_student_metrics" (
  "student_id" bigint PRIMARY KEY,
  "risk_level" varchar(10),
  "last_computed" timestamp(0)
);

CREATE TABLE "enso_roles_group_assignations" (
  "id" bigint PRIMARY KEY,
  "role_id" bigint NOT NULL,
  "enso_group_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE TABLE "enso_roles_ad_group_assignations" (
  "id" bigint PRIMARY KEY,
  "role_id" bigint NOT NULL,
  "ad_group_id" bigint NOT NULL,
  "created_at" timestamp(0),
  "updated_at" timestamp(0)
);

CREATE UNIQUE INDEX "provinces_name_country_id_unique" ON "provinces" ("name", "country_id");

CREATE UNIQUE INDEX "cities_name_province_id_unique" ON "cities" ("name", "province_id");

CREATE UNIQUE INDEX "UK, collection_id_game_id" ON "enso_collections_games" ("collection_id", "game_id");

CREATE UNIQUE INDEX "idx_assignation_user" ON "enso_roles_assignations" ("role_id", "enso_user_id");

CREATE UNIQUE INDEX ON "enso_student_moods" ("student_id", "date");

CREATE UNIQUE INDEX ON "enso_roles_group_assignations" ("role_id", "enso_group_id");

CREATE UNIQUE INDEX ON "enso_roles_ad_group_assignations" ("role_id", "ad_group_id");

COMMENT ON COLUMN "enso_student_moods"."mood" IS 'CHECK (mood in ("bad", "regular", "good", "great"))';

COMMENT ON COLUMN "enso_student_metrics"."risk_level" IS 'CHECK (risk_level in ("low", "medium", "high"))';

ALTER TABLE "provinces" ADD CONSTRAINT "fk_provinces_countries" FOREIGN KEY ("country_id") REFERENCES "countries" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "cities" ADD CONSTRAINT "fk_cities_provinces" FOREIGN KEY ("province_id") REFERENCES "provinces" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "courses" ADD CONSTRAINT "fk_courses_training_areas" FOREIGN KEY ("training_area_id") REFERENCES "training_areas" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "courses" ADD CONSTRAINT "fk_courses_centers" FOREIGN KEY ("center_id") REFERENCES "centers" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "emails" ADD CONSTRAINT "fk_emails_users" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_data" ADD CONSTRAINT "fk_users_data_users" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_data" ADD CONSTRAINT "fk_users_data_cities" FOREIGN KEY ("city_id") REFERENCES "cities" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_data" ADD CONSTRAINT "fk_users_data_document_types" FOREIGN KEY ("document_type_id") REFERENCES "document_types" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_courses" ADD CONSTRAINT "fk_users_courses_users" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_courses" ADD CONSTRAINT "fk_users_courses_courses" FOREIGN KEY ("course_id") REFERENCES "courses" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "users_courses" ADD CONSTRAINT "fk_users_courses_roles" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_collections_games" ADD CONSTRAINT "fk_enso_collections_games_collection" FOREIGN KEY ("collection_id") REFERENCES "enso_collections" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_collections_games" ADD CONSTRAINT "fk_enso_collections_games_game" FOREIGN KEY ("game_id") REFERENCES "enso_games" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_files" ADD CONSTRAINT "fk_enso_files_user" FOREIGN KEY ("owner_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_sop_tracking" ADD CONSTRAINT "fk_enso_sop_tracking_student" FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_messages" ADD CONSTRAINT "fk_enso_messages_sender" FOREIGN KEY ("sender_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_messages_recipients" ADD CONSTRAINT "fk_enso_messages_recipients_recipient" FOREIGN KEY ("recipient_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_messages_recipients" ADD CONSTRAINT "fk_enso_messages_recipients_message" FOREIGN KEY ("message_id") REFERENCES "enso_messages" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_messages_recipients" ADD CONSTRAINT "fk_enso_messages_recipients_recipient_type" FOREIGN KEY ("recipient_type_id") REFERENCES "enso_recipient_types" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_users" ADD CONSTRAINT "fk_enso_users_external" FOREIGN KEY ("external_user_id") REFERENCES "users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_family_student" ADD CONSTRAINT "fk_enso_family_student_child" FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_family_student" ADD CONSTRAINT "fk_enso_family_student_family" FOREIGN KEY ("family_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_games_sessions" ADD CONSTRAINT "fk_enso_users_games_student" FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_collections_groups" ADD CONSTRAINT "fk_enso_coll_courses_coll" FOREIGN KEY ("collection_id") REFERENCES "enso_collections" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_games_sessions" ADD CONSTRAINT "fk_enso_coll_games_game" FOREIGN KEY ("collection_game_id") REFERENCES "enso_collections_games" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_appt_user" ADD CONSTRAINT "fk_enso_appt_user_appt" FOREIGN KEY ("appt_id") REFERENCES "enso_appointments" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_appt_user" ADD CONSTRAINT "fk_enso_appt_user_user" FOREIGN KEY ("user_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_tag_relations" ADD CONSTRAINT "fk_enso_tags_relation" FOREIGN KEY ("tag_id") REFERENCES "enso_tags" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_family_student" ADD FOREIGN KEY ("relationship_type_id") REFERENCES "enso_relation_types" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_slugs_roles" ADD CONSTRAINT "fk_slugs_roles_role" FOREIGN KEY ("role_id") REFERENCES "enso_roles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_slugs_roles" ADD CONSTRAINT "fk_slugs_roles_slug" FOREIGN KEY ("slug_id") REFERENCES "enso_slugs" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_assignations" ADD CONSTRAINT "fk_roles_assignations_role" FOREIGN KEY ("role_id") REFERENCES "enso_roles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_assignations" ADD CONSTRAINT "fk_roles_assignations_user" FOREIGN KEY ("enso_user_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_users_groups" ADD CONSTRAINT "fk_users_groups_user" FOREIGN KEY ("user_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_users_groups" ADD CONSTRAINT "fk_users_groups_group" FOREIGN KEY ("group_id") REFERENCES "enso_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_groups_ad" ADD CONSTRAINT "fk_enso_groups_ad_group" FOREIGN KEY ("enso_group_id") REFERENCES "enso_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_groups_ad" ADD CONSTRAINT "fk_enso_groups_ad_adgroup" FOREIGN KEY ("ad_group_id") REFERENCES "ad_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_student_metrics" ADD CONSTRAINT "fk_enso_student_metrics_student" FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_student_moods" ADD CONSTRAINT "fk_enso_student_metrics_student" FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_collections_groups" ADD CONSTRAINT "fk_enso_collections_groups" FOREIGN KEY ("group_id") REFERENCES "enso_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_users_groups" ADD FOREIGN KEY ("teacher_id") REFERENCES "enso_users" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_group_assignations" ADD FOREIGN KEY ("role_id") REFERENCES "enso_roles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_ad_group_assignations" ADD FOREIGN KEY ("role_id") REFERENCES "enso_roles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_group_assignations" ADD FOREIGN KEY ("enso_group_id") REFERENCES "enso_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "enso_roles_ad_group_assignations" ADD FOREIGN KEY ("ad_group_id") REFERENCES "ad_groups" ("id") DEFERRABLE INITIALLY IMMEDIATE;

-- Defer constraint checking for INSERT
BEGIN;
SET CONSTRAINTS ALL DEFERRED;

INSERT INTO "centers" ("id", "name", "address", "cif", "center_code")
VALUES
  (0, 'La Sagrera', 'Carrer Monlau 2', '001', 'LS'),
  (1, 'La Maquinista', 'Carrer de Potosí', '010', 'LM');
INSERT INTO "enso_roles" ("id", "name", "description")
VALUES
  (0, 'Admin', 'Administrador del sistema'),
  (1, 'SOP', 'Miembro del Soporte de Orientación Pedagógica'),
  (2, 'Teacher', 'Docente'),
  (3, 'Student', 'Alumno'),
  (4, 'Familiar', 'Familiar legal del alumno');
INSERT INTO "enso_relation_types" ("id", "type")
VALUES
  (0, 'Father'),
  (1, 'Mother'),
  (2, 'Sister'),
  (3, 'Brother'),
  (4, 'Aunt'),
  (5, 'Uncle'),
  (6, 'Legal Guardian');
INSERT INTO "enso_recipient_types" ("id", "name")
VALUES
  (0, 'To'),
  (1, 'CC'),
  (2, 'BCC');
INSERT INTO "enso_slugs" ("id", "slug")
VALUES
  (0, 'page.games'),
  (1, 'page.users'),
  (2, 'page.groups');

SET CONSTRAINTS ALL IMMEDIATE;
COMMIT;
