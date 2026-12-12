import type { Message } from "@squaredr/fieldcraft";

/**
 * The fields' text, in English. Imported by the field components only, so a
 * form downloads it with its first field, not before.
 */
export const fieldMessages = {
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
  "welcome.start": "Start",
  "video.youtube": "YouTube video",
  "video.vimeo": "Vimeo video",
  "video.unsupported": "Your browser does not support the video tag.",
} satisfies Record<string, Message>;
