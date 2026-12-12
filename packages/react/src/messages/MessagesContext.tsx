import { createContext, useCallback, useContext, type ReactNode } from "react";
import {
  translate,
  type MessageKey,
  type MessageVars,
  type MessagesInput,
} from "./default-messages";

const MessagesContext = createContext<MessagesInput | undefined>(undefined);

/** Supplies `messages` to everything inside it; `FormRenderer` sets one up from its prop. */
export function MessagesProvider({
  messages,
  children,
}: {
  messages?: MessagesInput;
  children: ReactNode;
}) {
  return <MessagesContext.Provider value={messages}>{children}</MessagesContext.Provider>;
}

/** `t(key, vars)`: the text for a message key, from the nearest `messages`, else English. */
export function useMessages(): (key: MessageKey, vars?: MessageVars) => string {
  const messages = useContext(MessagesContext);
  return useCallback((key, vars) => translate(messages, key, vars), [messages]);
}
