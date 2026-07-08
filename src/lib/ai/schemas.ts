import { z } from "zod";

import type {
  ChatRequest,
  ProductDescriptionRequest,
} from "@/lib/contracts";

const productFunctionSchema = z.enum([
  "relaxation",
  "focus",
  "sleep-support",
  "skin-care",
  "home-fragrance",
  "gift",
]);

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(1200),
      }),
    )
    .min(1)
    .max(12),
}) satisfies z.ZodType<ChatRequest>;

export const productDescriptionRequestSchema = z.object({
  productName: z.string().max(120),
  form: z.enum([
    "essential-oil",
    "roll-on",
    "soap",
    "diffuser",
    "perfume",
    "body-oil",
    "bundle",
  ]),
  origin: z.string().max(160),
  aromaProfile: z.string().max(240),
  functions: z.array(productFunctionSchema).max(6),
  safetyNotes: z.string().max(360),
  targetAudience: z.string().max(180),
  tone: z.enum(["premium", "educational", "concise"]),
}) satisfies z.ZodType<ProductDescriptionRequest>;
