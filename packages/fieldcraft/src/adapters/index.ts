// `@squaredr/fieldcraft/adapters`: where responses and drafts go. Each
// adapter is also its own subpath (`/adapters/postgres`, `/adapters/supabase`,
// `/adapters/webhook`), so an app pulls in only the database client it uses.
export * from "./postgres";
export * from "./supabase";
export * from "./webhook";
