"use client";

import { useEffect, useState } from "react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { measureSchema, type Gzip, type Sizes } from "@/utils/playground/sizes";

export function useSchemaSizes(schema: FormEngineSchema, gzip: Gzip | undefined): Sizes | null {
  const [sizes, setSizes] = useState<Sizes | null>(null);
  useEffect(() => {
    let current = true;
    measureSchema(schema, gzip)
      .catch(() => measureSchema(schema, undefined))
      .then((result) => {
        // A slower measurement of the previous scenario must not overwrite this one.
        if (current) setSizes(result);
      });
    return () => {
      current = false;
    };
  }, [schema, gzip]);
  return sizes;
}
