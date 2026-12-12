import { coreMessages } from "./default-messages";
import { fieldMessages } from "./field-messages";

/** Every string the renderer and its fields show, in English. Keys are stable; spread and override. */
export const defaultMessages = { ...coreMessages, ...fieldMessages };
