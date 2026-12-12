// @squaredr/fieldcraft/react/fields: every built-in field component, and the
// registry of all of them. Tree-shakeable: importing one component costs
// that component. Forms do not need this entry: <FormRenderer> loads the
// built-in fields a form uses on demand. Use it to wrap or extend a field,
// or to register every field up front (components={defaultRegistry}).

export { defaultRegistry } from "./registry/default-registry";

// ---- Field Components ----
// Text
export { ShortTextField } from "./components/fields/ShortTextField";
export { LongTextField } from "./components/fields/LongTextField";
export { EmailField } from "./components/fields/EmailField";
export { PhoneField } from "./components/fields/PhoneField";
export { PhoneInternationalField } from "./components/fields/PhoneInternationalField";
export { UrlField } from "./components/fields/UrlField";
export { LegalNameField } from "./components/fields/LegalNameField";

// Numeric
export { NumberField } from "./components/fields/NumberField";
export { SliderField } from "./components/fields/SliderField";
export { RatingField } from "./components/fields/RatingField";
export { NpsField } from "./components/fields/NpsField";
export { LikertField } from "./components/fields/LikertField";
export { OpinionScaleField } from "./components/fields/OpinionScaleField";

// Selection
export { SingleSelectField } from "./components/fields/SingleSelectField";
export { MultiSelectField } from "./components/fields/MultiSelectField";
export { DropdownField } from "./components/fields/DropdownField";
export { BooleanField } from "./components/fields/BooleanField";
export { CountrySelectField } from "./components/fields/CountrySelectField";
export { RankingField } from "./components/fields/RankingField";

// Date/Time
export { DateField } from "./components/fields/DateField";
export { DateRangeField } from "./components/fields/DateRangeField";
export { TimeField } from "./components/fields/TimeField";
export { AppointmentField } from "./components/fields/AppointmentField";

// Media
export { FileUploadField } from "./components/fields/FileUploadField";
export { SignatureField } from "./components/fields/SignatureField";
export { ImageCaptureField } from "./components/fields/ImageCaptureField";

// Advanced
export { AddressField } from "./components/fields/AddressField";
export { PaymentField } from "./components/fields/PaymentField";
export { MatrixField } from "./components/fields/MatrixField";
export { RepeaterField } from "./components/fields/RepeaterField";
export { CalculatedField } from "./components/fields/CalculatedField";
export { HiddenField } from "./components/fields/HiddenField";
export { ScoringField } from "./components/fields/ScoringField";

// Structural
export { ConsentField } from "./components/fields/ConsentField";
export { InfoBlockField } from "./components/fields/InfoBlockField";
export { SectionHeaderField } from "./components/fields/SectionHeaderField";
export { PageBreakField } from "./components/fields/PageBreakField";

// Content & Visual
export { WelcomeScreenField } from "./components/fields/WelcomeScreenField";
export { ThankYouScreenField } from "./components/fields/ThankYouScreenField";
export { RichTextField } from "./components/fields/RichTextField";
export { ImageField } from "./components/fields/ImageField";
export { VideoField } from "./components/fields/VideoField";
export { DividerField } from "./components/fields/DividerField";
export { SpacerField } from "./components/fields/SpacerField";

// ---- Shared ----
export { FieldWrapper, fieldAria } from "./components/fields/FieldWrapper";

// ---- UI Primitives (shadcn/Radix) ----
export { Alert, AlertTitle, AlertDescription } from "./components/ui/alert";
export { Badge, badgeVariants } from "./components/ui/badge";
export { Button, buttonVariants } from "./components/ui/button";
export { Calendar, CalendarDayButton } from "./components/ui/calendar";
export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent } from "./components/ui/card";
export { Checkbox } from "./components/ui/checkbox";
export { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./components/ui/collapsible";
export { Input } from "./components/ui/input";
export { Label } from "./components/ui/label";
export {
  Popover, PopoverTrigger, PopoverContent, PopoverAnchor,
  PopoverHeader, PopoverTitle, PopoverDescription,
} from "./components/ui/popover";
export { Progress } from "./components/ui/progress";
export { RadioGroup, RadioGroupItem } from "./components/ui/radio-group";
export {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel,
  SelectScrollDownButton, SelectScrollUpButton, SelectSeparator,
  SelectTrigger, SelectValue,
} from "./components/ui/select";
export { Separator } from "./components/ui/separator";
export { Slider } from "./components/ui/slider";
export { Switch } from "./components/ui/switch";
export {
  Table, TableHeader, TableBody, TableFooter,
  TableRow, TableHead, TableCell, TableCaption,
} from "./components/ui/table";
export { Textarea } from "./components/ui/textarea";
export { Toggle, toggleVariants } from "./components/ui/toggle";
export { ToggleGroup, ToggleGroupItem } from "./components/ui/toggle-group";

// ---- Data (re-exported from core for convenience) ----
export { COUNTRIES, type Country } from "@squaredr/fieldcraft";
export { TIMEZONES, type Timezone } from "@squaredr/fieldcraft";

// ---- Utils ----
export { cn } from "./utils/cn";
export { formatPhone, formatCurrency, formatFileSize, truncate } from "./utils/format-helpers";
// Custom field components need these to honour `labelFormat` / `helpTextFormat`
// the way the built-in fields do. Without them a custom field would silently
// render markdown source as literal text.
export {
  FormattedText,
  inlineMarkdownToHtml,
} from "./utils/inline-markdown";
