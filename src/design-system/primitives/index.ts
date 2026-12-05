/*
 * Design-system primitives (Phase 02, Stream A). See README.md in this folder for APIs and states.
 * Compound components (Field, Card, Tabs) also export their parts by name for Server Components.
 */
export { Button, buttonClasses } from "./Button";
export type { ButtonProps, ButtonAsButtonProps, ButtonAsLinkProps, ButtonVariant, ButtonSize } from "./Button";
export { IconButton } from "./IconButton";
export type { IconButtonProps } from "./IconButton";

export {
  Field,
  FieldRoot,
  FieldLabel,
  FieldHint,
  FieldError,
  useFieldContext,
  useFieldControl,
  controlClasses,
} from "./Field";
export type { FieldProps, FieldControlProps } from "./Field";
export { Input } from "./Input";
export type { InputProps } from "./Input";
export { Textarea } from "./Textarea";
export type { TextareaProps } from "./Textarea";
export { Select } from "./Select";
export type { SelectProps } from "./Select";
export { Checkbox } from "./Checkbox";
export type { CheckboxProps } from "./Checkbox";
export { Switch } from "./Switch";
export type { SwitchProps } from "./Switch";
export { RadioGroup } from "./RadioGroup";
export type { RadioGroupProps, RadioOption } from "./RadioGroup";
export { PasswordInput, PASSWORD_AUTO_HIDE_MS } from "./PasswordInput";
export type { PasswordInputProps } from "./PasswordInput";
export { SuggestionInput, filterSuggestions } from "./SuggestionInput";
export type { SuggestionInputProps, Suggestion } from "./SuggestionInput";
export { EmailField } from "./EmailField";
export type { EmailFieldProps } from "./EmailField";
export { PhoneField } from "./PhoneField";
export type { PhoneFieldProps } from "./PhoneField";

export { Badge } from "./Badge";
export type { BadgeProps, BadgeTone } from "./Badge";
export { Card, CardRoot, CardHeader, CardTitle, CardBody, CardFooter } from "./Card";
export type { CardProps, CardTitleProps } from "./Card";
export { ListRow } from "./ListRow";
export type { ListRowProps } from "./ListRow";
export { Tabs, TabsRoot, TabsList, Tab, TabPanel } from "./Tabs";
export type { TabsProps, TabsListProps, TabProps, TabPanelProps } from "./Tabs";
export { Skeleton } from "./Skeleton";
export type { SkeletonProps } from "./Skeleton";
export { Spinner, SpinnerGlyph } from "./Spinner";
export type { SpinnerProps } from "./Spinner";
export { Kbd } from "./Kbd";
export { Divider } from "./Divider";
export type { DividerProps } from "./Divider";
export { VisuallyHidden } from "./VisuallyHidden";
export { Avatar, Monogram, initials, tintIndex } from "./Avatar";
export type { AvatarProps, MonogramProps } from "./Avatar";

export { DataTable } from "./DataTable";
export type { DataTableProps, DataTableColumn } from "./DataTable";
export { ChartFrame } from "./ChartFrame";
export type { ChartFrameProps } from "./ChartFrame";
export { BarChart } from "./BarChart";
export type { BarChartProps } from "./BarChart";
export { LineChart } from "./LineChart";
export { AllocationBar } from "./AllocationBar";
export type { AllocationBarProps, AllocationItem } from "./AllocationBar";
export type { LineChartProps } from "./LineChart";
export { linearScale } from "./chartScale";
export type { ChartDatum } from "./chartScale";

export { MoneyText, formatMoney } from "./MoneyText";
export type { MoneyTextProps } from "./MoneyText";
export { SecretText } from "./SecretText";
export type { SecretTextProps } from "./SecretText";
export { PaymentCard } from "./PaymentCard";
export type { PaymentCardProps, CardNetwork, PaymentCardTone } from "./PaymentCard";
