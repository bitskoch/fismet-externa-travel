CREATE TYPE "public"."rol" AS ENUM('admin', 'usuario');--> statement-breakpoint
CREATE TYPE "public"."tipo_ausencia" AS ENUM('viaje', 'permiso', 'otro');--> statement-breakpoint
CREATE TABLE "areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	CONSTRAINT "areas_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "ausencias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"tipo" "tipo_ausencia" NOT NULL,
	"fecha_inicio" date NOT NULL,
	"fecha_fin" date NOT NULL,
	"hora_inicio" time,
	"hora_fin" time,
	"motivo" text,
	CONSTRAINT "fechas_validas" CHECK ("ausencias"."fecha_fin" >= "ausencias"."fecha_inicio")
);
--> statement-breakpoint
CREATE TABLE "comprobantes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ausencia_id" uuid NOT NULL,
	"ruta_imagen" text NOT NULL,
	"monto" numeric(10, 2)
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY NOT NULL,
	"area_id" uuid,
	"nombre" text NOT NULL,
	"rol" "rol" DEFAULT 'usuario' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ausencias" ADD CONSTRAINT "ausencias_user_id_usuarios_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_ausencia_id_ausencias_id_fk" FOREIGN KEY ("ausencia_id") REFERENCES "public"."ausencias"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE no action ON UPDATE no action;