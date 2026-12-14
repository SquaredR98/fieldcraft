"use client";

import { createContext, useContext } from "react";
import type { Flow } from "./useFlow";

export const FlowContext = createContext<Flow | null>(null);

export function useFlowContext(): Flow {
  const flow = useContext(FlowContext);
  if (!flow) throw new Error("useFlowContext must be used inside <FlowProvider>");
  return flow;
}
