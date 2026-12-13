// @squaredr/fieldcraft — the 2.0 engine.
// Everything @squaredr/fieldcraft-core exports, unchanged (the authoring format
// and the createEngine API stay the same), plus the flow map.

// Types — Schema
export type {
  FormEngineSchema,
  Section,
  Question,
  Option,
  QuestionLayout,
  BrandingConfig,
  SubmitAction,
  CompleteAction,
  SectionExitAction,
  JumpRule,
} from "./types/schema";

// Types — Question Types + Configs
export type {
  QuestionType,
  QuestionConfig,
  ShortTextConfig,
  UrlConfig,
  PhoneConfig,
  LongTextConfig,
  NumberConfig,
  SliderConfig,
  RatingConfig,
  NpsConfig,
  LikertConfig,
  OpinionScaleConfig,
  SingleSelectConfig,
  MultiSelectConfig,
  DropdownConfig,
  BooleanConfig,
  CountrySelectConfig,
  RankingConfig,
  DateConfig,
  DateRangeConfig,
  TimeConfig,
  AppointmentSlot,
  AppointmentConfig,
  FileUploadConfig,
  SignatureConfig,
  ImageCaptureConfig,
  AddressConfig,
  PaymentConfig,
  MatrixConfig,
  RepeaterConfig,
  RepeaterField,
  CalculatedConfig,
  HiddenConfig,
  ScoringConfig,
  ConsentConfig,
  InfoBlockConfig,
  SectionHeaderConfig,
  PageBreakConfig,
  PhoneInternationalConfig,
  LegalNameConfig,
  WelcomeScreenConfig,
  ThankYouScreenConfig,
  RichTextConfig,
  ImageConfig,
  VideoConfig,
  DividerConfig,
  SpacerConfig,
} from "./types/question-types";

// Types — Conditions
export type { ConditionExpression, ConditionOperator } from "./types/conditions";

// Types — Validation
export type { ValidationRule, CustomValidator, AsyncValidator } from "./types/validation";

// Types — Settings
export type { FormSettings, PrefillConfig } from "./types/settings";

// Types — State
export type { FormState } from "./types/state";

// Types — Adapters
export type {
  SubmitAdapter,
  DraftAdapter,
  DraftData,
  AnalyticsAdapter,
  SchemaAdapter,
  SchemaListItem,
  SchemaListParams,
  SchemaListResult,
} from "./types/adapters";

// Types — Response
export type {
  FormResponse,
  SubmitResult,
  SubmitErrorDetail,
  SubmitErrorKind,
} from "./types/response";

// Types — Theme
export type { FormEngineTheme } from "./types/theme";

// Engine
export { createEngine } from "./engine/create-engine";
export { createFlowEngine, FlowInputError } from "./engine/create-flow-engine";
export type {
  FlowInput,
  FlowEngineOptions,
  LeanEngine,
  ContentListener,
} from "./engine/create-flow-engine";
export { ContentLoadError } from "./engine/content-loader";
export type {
  ContentLoader,
  ContentState,
  ContentStatus,
  LoaderOptions,
} from "./engine/content-loader";
export type { FormEngine, EngineOptions, ValidationResult } from "./engine/create-engine";
export type { FieldCraftEvent, OnEventCallback } from "./engine/analytics-emitter";
export type { DraftSnapshot } from "./engine/draft-manager";
export type { VisibleQuestion } from "./engine/navigation";
export type { TelemetryEvent } from "./types/telemetry";

// Adapters
export { createHttpAdapter } from "./adapters/http-adapter";
export type { HttpAdapterConfig } from "./adapters/http-adapter";
export { createHttpSchemaAdapter } from "./adapters/http-schema-adapter";
export type { HttpSchemaAdapterConfig } from "./adapters/http-schema-adapter";
export type { FormAdapter } from "./adapters/adapter-interface";

// Validator Registry
export { createValidatorRegistry } from "./validators/registry";
export { isDisplayType, isQuestionStep } from "./engine/next-candidates";
export {
  displayValue,
  escapeHtml,
  escapeMarkdown,
  interpolate,
  textRefs,
  type FormatValue,
  type InterpolateOptions,
} from "./engine/interpolate";
export {
  defaultValidationMessages,
  formatMessage,
  validationMessage,
  type Message,
  type MessageVars,
  type ValidationMessageKey,
  type ValidationMessagesInput,
} from "./validators/messages";
export type { ValidatorRegistry, ValidatorMetadata } from "./validators/registry";

// Schema Validation
export { validateSchema, FormEngineSchemaError } from "./schema/schema-validator";

// Data
export { COUNTRIES, type Country } from "./data/countries";
export { TIMEZONES, type Timezone } from "./data/timezones";

// Utils
export { deepEqual } from "./utils/deep-equal";
export { generateSessionToken } from "./utils/session-token";
export { exportFormData } from "./utils/export";
export type { ExportFormat } from "./utils/export";
export { evaluateFunction } from "./utils/expression-parser";
export {
  getFieldById,
  getAllFieldIds,
  getRequiredFieldIds,
  cloneSchema,
  mergeSchemas,
  createEmptySchema,
  schemaDiff,
  migrateSchema,
} from "./utils/schema-utils";
export type { SchemaDiff } from "./utils/schema-utils";
export { flattenFormValues, unflattenFormValues } from "./utils/form-utils";
export { validateResponse, formatResponseValues, flattenResponse } from "./utils/response-utils";
export { validateFormValues } from "./utils/form-validation";

// The 2.0 flow map: compile, expand, validate.
export * from "./flow";
