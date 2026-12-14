import type { FormEngineSchema } from "../index";

export type TemplateCategory =
  | "general"
  | "feedback"
  | "marketing"
  | "support"
  | "hr"
  | "ecommerce"
  | "healthcare";

export type TemplateMeta = {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  fieldCount: number;
  sectionCount: number;
  tags: string[];
};

export type Template = {
  meta: TemplateMeta;
  schema: FormEngineSchema;
};
