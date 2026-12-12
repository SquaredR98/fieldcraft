import { defaultMessages } from "./all-messages";
import { useText } from "./MessagesContext";
import type { MessageKey, MessageVars } from "./default-messages";

/** `t(key, vars)`: the text for any message key, from the nearest `messages`, else English. */
export function useMessages(): (key: MessageKey, vars?: MessageVars) => string {
  return useText(defaultMessages);
}
