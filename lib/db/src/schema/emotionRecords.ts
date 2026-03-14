import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const emotionRecordsTable = pgTable("emotion_records", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  emotion: text("emotion").notNull(),
  hiddenEmotion: text("hidden_emotion").notNull(),
  burnoutRisk: text("burnout_risk").notNull(),
  confidence: real("confidence").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertEmotionRecordSchema = createInsertSchema(emotionRecordsTable).omit({ id: true, timestamp: true });
export type InsertEmotionRecord = z.infer<typeof insertEmotionRecordSchema>;
export type EmotionRecord = typeof emotionRecordsTable.$inferSelect;
