// @squaredr/fieldcraft/react — the React renderer for FieldCraft: hooks,
// components, theming and the field registry. Importing it prints nothing.

// ---- Engine (re-exported from @squaredr/fieldcraft for convenience) ----
export { createEngine } from "@squaredr/fieldcraft";
export type { FormEngine, EngineOptions, ValidationResult } from "@squaredr/fieldcraft";

// ---- Hooks ----
export { useEngine, type EngineInput } from "./hooks/useEngine";
export { useEngineState, useContentStatus } from "./hooks/useEngineState";
export { useStepUrl, type StepUrlOptions } from "./hooks/useStepUrl";
export { useFormEngine, type UseFormEngineReturn } from "./hooks/useFormEngine";
export { useFieldValue } from "./hooks/useFieldValue";
export { useFieldError } from "./hooks/useFieldError";
export { useSectionProgress, type SectionProgress } from "./hooks/useSectionProgress";
export { useFormDirty } from "./hooks/useFormDirty";
export { useFieldVisibility } from "./hooks/useFieldVisibility";
export { useFormProgress, type FormProgress } from "./hooks/useFormProgress";
export { useConditionalFields } from "./hooks/useConditionalFields";
export { useFormSubmit, type UseFormSubmitReturn } from "./hooks/useFormSubmit";
export { useFieldOptions, type FieldOption } from "./hooks/useFieldOptions";
export { useField, type UseFieldResult } from "./hooks/useField";
export {
  useReferenceData,
  type ReferenceData,
  type CountryData,
  type AddressFormatData,
  type AddressLookup,
} from "./data/ReferenceDataContext";

// ---- Theme ----
export { FormEngineThemeProvider, useTheme } from "./theme/ThemeProvider";
export { themeToCssVars } from "./theme/theme-to-css-vars";

// ---- Registry ----
export {
  type FieldProps,
  type FieldComponent,
  type FieldRegistry,
  createFieldRegistry,
  mergeRegistries,
} from "./registry/field-registry";
export { preloadFields } from "./registry/lazy-fields";
export { FieldRegistryProvider, useFieldRegistry } from "./registry/FieldRegistryContext";

// ---- Core Components ----
export {
  Form,
  FormEngineRenderer,
  FormRenderer,
  type FormEngineRendererProps,
  type FormRendererProps,
} from "./components/FormEngineRenderer";
export { StepPlaceholder } from "./components/StepPlaceholder";

// ---- Settings ----
export { defaultAutoAdvanceTypes, type AutoAdvance } from "./utils/auto-advance";
export { choiceKey, choiceIndex, type ChoiceKeys } from "./utils/choice-keys";
export { useChoiceKeys } from "./hooks/useChoiceKeys";
export { useChapters, useReviewSections, useStepList, useStepNavigation, useStepProgress } from "./hooks/useSteps";
export type {
  ChapterState,
  Chapters,
  ReviewAnswer,
  ReviewSection,
  StepItem,
  StepList,
  StepNavigation,
  StepProgress,
  StepStatus,
} from "./utils/steps";

// ---- Slots ----
export {
  SlotsProvider,
  useSlots,
  type AsideSlotProps,
  type FieldSkeletonSlotProps,
  type LoadingSlotProps,
  type ChoiceKeySlotProps,
  type HeaderSlotProps,
  type NavigationSlotProps,
  type NoticeSlotProps,
  type Slots,
  type StepTransitionSlotProps,
  type StepperSlotProps,
  type ReviewSlotProps,
} from "./slots/SlotsContext";
export { useStepTransition, type StepTransition } from "./hooks/useStepTransition";
export { useReducedMotion } from "./hooks/useReducedMotion";
export type { Motion, MotionStyle } from "./utils/motion";

// ---- {{field}} in text ----
export { InterpolationProvider, useInterpolate, type Fill } from "./interpolation/InterpolationContext";
export { interpolateField } from "./utils/interpolate-field";

// ---- Loading ----
export { LoadingProvider, useFormLoading, type FormLoading } from "./loading/LoadingContext";
export { SkeletonField } from "./components/SkeletonField";
export { skeletonShape, type SkeletonShape } from "./utils/skeleton-shape";

export { FormDialog, type FormDialogProps } from "./components/FormDialog";

// ---- Messages ----
export {
  coreMessages,
  formatMessage,
  type Message,
  type MessageKey,
  type MessageVars,
  type Messages,
  type MessagesInput,
} from "./messages/default-messages";
export { MessagesProvider } from "./messages/MessagesContext";

// ---- Layouts ----
export {
  layouts,
  type Layout,
  type LayoutName,
  type LayoutInput,
} from "./layouts/layout";
export type { Placement } from "./layouts/placement";
export { SectionRenderer, type SectionRendererProps } from "./components/SectionRenderer";
export { FieldRenderer, type FieldRendererProps } from "./components/FieldRenderer";
export { ProgressBar, type ProgressBarProps } from "./components/ProgressBar";
export { NavigationButtons, type NavigationButtonsProps } from "./components/NavigationButtons";
export { SectionNavigation, type SectionNavigationProps } from "./components/SectionNavigation";
export { ErrorSummary, type ErrorSummaryProps } from "./components/ErrorSummary";
export {
  SubmitErrorNotice,
  type SubmitErrorNoticeProps,
} from "./components/SubmitErrorNotice";
export {
  FormActionsProvider,
  useFormActions,
  type FormActions,
} from "./components/FormActionsContext";
export { DraftResumePrompt, type DraftResumePromptProps } from "./components/DraftResumePrompt";
export { CompletionScreen, type CompletionScreenProps } from "./components/CompletionScreen";

// Field components and the all-fields registry live at
// "@squaredr/fieldcraft/react/fields". The renderer loads built-in fields on
// demand (REACT-17); exporting them here would put every field back into
// every app's initial download.

// The engine's types most React code needs, so one import line is enough.
export type {
  FormEngineSchema,
  FormEngineTheme,
  FormResponse,
  FormState,
} from "@squaredr/fieldcraft";
