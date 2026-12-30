import { sql } from "drizzle-orm";
import { check, date, numeric, pgEnum, pgTable, text, time, uuid } from "drizzle-orm/pg-core";

export const rol = pgEnum("rol", ["admin", "usuario"]);
export const tipo = pgEnum("tipo_ausencia", ["viaje", "permiso", "otro"]);

export const usuarios = pgTable("usuarios", {
  id: uuid().primaryKey(), // mismo id que auth.users
  nombre: text().notNull(),
  alias: text().notNull(),
  rol: rol().notNull().default("usuario"),
});
export const ausencias = pgTable("ausencias", {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  tipo: tipo().notNull(),
  fechaInicio: date("fecha_inicio").notNull(),
  fechaFin: date("fecha_fin").notNull(),
  destino: text(),
  horaInicio: time("hora_inicio"),
  horaFin: time("hora_fin"),
  motivo: text(),
}, (t) => [check("fechas_validas", sql`${t.fechaFin} >= ${t.fechaInicio}`)]);
export const comprobantes = pgTable("comprobantes", {
  id: uuid().primaryKey().defaultRandom(),
  ausenciaId: uuid("ausencia_id").notNull().references(() => ausencias.id, { onDelete: "cascade" }),
  rutaImagen: text("ruta_imagen").notNull(),
  descripcion: text(),
  monto: numeric({ precision: 10, scale: 2 }),
});
