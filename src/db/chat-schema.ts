import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

export const threads = pgTable(
  "threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    title: text("title").notNull().default("New Chat"),
    activeModel: text("active_model").notNull().default("gemini-4-hydrogen"),
    mode: text("mode", { enum: ["chat", "search", "code"] }).notNull().default("chat"),
    isPinned: boolean("is_pinned").notNull().default(false),
    shareToken: text("share_token").unique(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("threads_user_updated_idx").on(t.userId, t.updatedAt)],
);

export type Attachment = { url: string; name: string; contentType: string; size: number };

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    threadId: uuid("thread_id").notNull().references(() => threads.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
    content: text("content").notNull(),
    modelUsed: text("model_used"),
    thinkingLevel: text("thinking_level"),
    tokenCount: integer("token_count").notNull().default(0),
    feedback: text("feedback", { enum: ["up", "down"] }),
    attachments: jsonb("attachments").$type<Attachment[]>(),
    embedding: vector("embedding", { dimensions: 768 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("messages_thread_idx").on(t.threadId, t.createdAt),
    index("messages_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);
