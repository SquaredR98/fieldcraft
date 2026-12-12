export type MessageVars = Record<string, string | number>;

/** A message: text with `{name}` placeholders, or a function of the same values. */
export type Message = string | ((vars: MessageVars) => string);

/** Every string the renderer shows, in English. Keys are stable; spread and override. */
export const defaultMessages = {
  "nav.back": "Back",
  "nav.next": "Next",
  "nav.submit": "Submit",
  "nav.submitting": "Submitting…",
  "nav.enterHint": "Press {key} to continue",
  "nav.enterKey": "Enter",

  "progress.label": "Progress",
  "progress.stepOf": "Step {current} of {total}",
  "progress.partOf": "Part {current} of {total}",
  "progress.sectionOf": "Section {current} of {total}",
  "progress.questionOf": "Question {current} of {total}",
  "progress.questionCount": "{current} / {total}",
  "sections.label": "Form sections",

  "status.loading": "Loading…",
  "status.loadError": "This step could not be loaded.",
  "status.retry": "Retry",
  "status.submitError": "We couldn't send your response. Please try again.",
  "status.completed": "Thank you! Your response has been submitted.",
  "status.recorded": "Your response has been recorded.",
  "status.continue": "Continue",
  "status.renderError": "Something went wrong rendering this section.",
  "status.renderErrorHelp": "Please refresh the page. If the problem persists, contact support.",
  "errors.summary": "Validation errors",

  "draft.title": "Resume draft",
  "draft.found": "You have a saved draft.",
  "draft.foundAt": "You have a saved draft from {date}.",
  "draft.resume": "Resume",
  "draft.startOver": "Start over",

  "choice.yes": "Yes",
  "choice.no": "No",
  "choice.other": "Other",
  "choice.otherOption": "Other...",
  "choice.otherPlaceholder": "Please specify...",
  "choice.select": "Select...",
  "choice.search": "Search...",
  "choice.noResults": "No results.",
  "choice.useTyped": 'Use "{text}"',
  "choice.selectedCount": "{count} selected",

  "country.placeholder": "Select country...",
  "country.search": "Search countries",
  "country.empty": "No country found.",
  "phone.countryCode": "Country code",

  "address.street": "Street address",
  "address.line2": "Apt, suite, etc. (optional)",
  "address.city": "City",
  "address.state": "State / Province",
  "address.postal": "ZIP / Postal",
  "address.country": "Country",

  "name.first": "First name",
  "name.middle": "Middle name",
  "name.last": "Last name",
  "name.suffix": "Suffix",
  "name.suffixPlaceholder": "Jr., Sr., III",

  "date.pick": "Pick a date",
  "date.pickRange": "Pick a date range",
  "date.rangeLimit": "Range limited to {days} days",
  "time.select": "Select time",

  "appointment.dates": "Available appointment dates",
  "appointment.timesTitle": "Available Times",
  "appointment.times": "Available appointment times",
  "appointment.selected": "Selected: {date} at {time}",
  "appointment.confirmed": "Confirmed",

  "file.choose": "Choose file",
  "file.chooseMany": "Choose files",
  "file.dropHint": "or drag and drop",
  "file.maxSize": "(max {max}MB)",
  "file.remove": "Remove {name}",
  "file.tooLarge": "{names} exceeded the {max}MB limit",
  "image.takePhoto": "Take photo",
  "image.takeOrChoose": "Take photo or choose from gallery",
  "image.remove": "Remove",
  "image.tooLarge": "File exceeds {max} MB limit",

  "consent.readMore": "Read more",
  "consent.showLess": "Show less",
  "nps.low": "Not likely",
  "nps.high": "Very likely",
  "rating.value": "{value} of {max}",
  "ranking.up": "Move {label} up",
  "ranking.down": "Move {label} down",
  "repeater.add": "+ Add entry",
  "repeater.remove": "Remove entry {index}",
  "repeater.removeShort": "Remove",
  "signature.clear": "Clear signature",
  "signature.pad": "{label} signature pad",
  "payment.title": "Payment Checkout",
  "pageBreak.label": "Page break",
  "video.youtube": "YouTube video",
  "video.vimeo": "Vimeo video",
  "video.unsupported": "Your browser does not support the video tag.",
} satisfies Record<string, Message>;

export type MessageKey = keyof typeof defaultMessages;

/** Messages to use in place of the defaults. */
export type Messages = Record<MessageKey, Message>;

/**
 * What `messages` accepts: some keys, or a function (for a translation
 * library) that returns `undefined` to keep the default.
 */
export type MessagesInput =
  | Partial<Messages>
  | ((key: MessageKey, vars?: MessageVars) => string | undefined);

/** A message's text, its placeholders filled. */
export function formatMessage(message: Message, vars: MessageVars = {}): string {
  if (typeof message === "function") {
    return message(vars);
  }
  return message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}

/** Looks up a key: the developer's messages first, then the default. */
export function translate(
  input: MessagesInput | undefined,
  key: MessageKey,
  vars?: MessageVars,
): string {
  if (typeof input === "function") {
    const text = input(key, vars);
    if (text !== undefined) {
      return text;
    }
  } else if (input?.[key] !== undefined) {
    return formatMessage(input[key]!, vars);
  }
  return formatMessage(defaultMessages[key], vars);
}
