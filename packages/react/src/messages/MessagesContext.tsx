import { createContext, useCallback, useContext, type ReactNode } from "react";
import {
  translate,
  type Message,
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

/** The renderer's own `t(key, vars)`: the nearest `messages`, then `defaults`, then core English. */
export function useText(
  defaults?: Partial<Record<MessageKey, Message>>,
): (key: MessageKey, vars?: MessageVars) => string {
  const messages = useContext(MessagesContext);
  return useCallback((key, vars) => translate(messages, key, vars, defaults), [messages, defaults]);
}
