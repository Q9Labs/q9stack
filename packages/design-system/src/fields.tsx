import { Checkbox as CheckboxControl, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Input as InputControl } from "@ui-sdk/react/input";
import { Switch as SwitchControl, SwitchThumb } from "@ui-sdk/react/switch";
import { Textarea as TextareaControl } from "@ui-sdk/react/textarea";
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { CheckGlyph, ChevronDownGlyph } from "./icons.tsx";
import { NativeSelect } from "./nativeSelect.ts";

interface FieldControl {
  readonly id: string;
  readonly describedBy: string | undefined;
  readonly invalid: boolean;
}

const FieldContext = createContext<FieldControl | null>(null);

interface ControlAria {
  readonly id?: string | undefined;
  readonly "aria-describedby"?: string | undefined;
  readonly "aria-invalid"?: ComponentProps<"input">["aria-invalid"];
}

/** Controls inside a Field inherit its id, description, and invalid state unless set explicitly. */
const useFieldControl = (own: ControlAria): ControlAria => {
  const field = useContext(FieldContext);
  return {
    id: own.id ?? field?.id,
    "aria-describedby": own["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": own["aria-invalid"] ?? (field?.invalid === true ? true : undefined),
  };
};

export const describedByFor = (
  controlId: string,
  hint: string | undefined,
  error: string | undefined,
): string | undefined => {
  if (error !== undefined) return `${controlId}-error`;
  if (hint !== undefined) return `${controlId}-hint`;
  return undefined;
};

export interface FieldProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly id?: string | undefined;
  readonly hint?: string | undefined;
  /** Replaces the hint while present, and marks the control invalid. */
  readonly error?: string | undefined;
}

export function Field({ id, label, hint, error, children }: FieldProps) {
  const generated = useId();
  const controlId = id ?? generated;
  const describedBy = describedByFor(controlId, hint, error);
  const message =
    error === undefined ? (
      <p id={describedBy} className="q9-field-hint">
        {hint}
      </p>
    ) : (
      <p id={describedBy} className="q9-field-error" role="alert">
        {error}
      </p>
    );
  return (
    <FieldContext.Provider value={{ id: controlId, describedBy, invalid: error !== undefined }}>
      <div className="q9-field">
        <label className="q9-field-label" htmlFor={controlId}>
          {label}
        </label>
        {children}
        {describedBy === undefined ? null : message}
      </div>
    </FieldContext.Provider>
  );
}

/** React also takes numbers and lists as a text value, and UI SDK takes strings only. */
const textValues = (
  value: ComponentProps<"input">["value"],
  defaultValue: ComponentProps<"input">["defaultValue"],
) => ({
  ...(value === undefined ? {} : { value: String(value) }),
  ...(defaultValue === undefined ? {} : { defaultValue: String(defaultValue) }),
});

export interface InputProps extends Omit<ComponentProps<"input">, "className" | "style"> {}

export function Input({
  value,
  defaultValue,
  disabled = false,
  readOnly = false,
  required = false,
  ...props
}: InputProps) {
  return (
    <InputControl
      {...props}
      {...useFieldControl(props)}
      {...textValues(value, defaultValue)}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      className="q9-input"
    />
  );
}

export interface TextareaProps extends Omit<
  ComponentProps<"textarea">,
  "className" | "style" | "onSubmit"
> {}

export function Textarea({
  value,
  defaultValue,
  disabled = false,
  readOnly = false,
  required = false,
  ...props
}: TextareaProps) {
  return (
    <TextareaControl
      {...props}
      {...useFieldControl(props)}
      {...textValues(value, defaultValue)}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      className="q9-textarea"
    />
  );
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean | undefined;
}

export interface SelectProps extends Omit<
  ComponentProps<"select">,
  "className" | "style" | "children"
> {
  readonly options: ReadonlyArray<SelectOption>;
}

/** Native select: the platform picker is the best one on touch and keeps full keyboard support. */
export function Select({ options, id: ownId, ...props }: SelectProps) {
  const { id, ...aria } = useFieldControl({ ...props, id: ownId });
  return (
    <span className="q9-select-wrap">
      <NativeSelect
        {...props}
        {...aria}
        {...(id === undefined ? {} : { id })}
        {...(props.value === undefined ? {} : { controlledValue: String(props.value) })}
        className="q9-select"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <span className="q9-select-chevron">
        <ChevronDownGlyph />
      </span>
    </span>
  );
}

export interface CheckboxProps {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
  readonly label: string;
  readonly disabled?: boolean | undefined;
  readonly name?: string | undefined;
}

export function Checkbox({ checked, onCheckedChange, label, disabled, name }: CheckboxProps) {
  return (
    <label className="q9-checkbox-row">
      <CheckboxControl
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
        disabled={disabled ?? false}
        {...(name === undefined ? {} : { name })}
        className="q9-checkbox"
      >
        <CheckboxIndicator className="q9-checkbox-indicator">
          <CheckGlyph />
        </CheckboxIndicator>
      </CheckboxControl>
      {label}
    </label>
  );
}

export interface SwitchProps {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
  readonly "aria-label": string;
  readonly disabled?: boolean | undefined;
  readonly name?: string | undefined;
}

export function Switch({
  checked,
  onCheckedChange,
  disabled,
  name,
  "aria-label": label,
}: SwitchProps) {
  return (
    <SwitchControl
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled ?? false}
      {...(name === undefined ? {} : { name })}
      aria-label={label}
      className="q9-switch"
    >
      <SwitchThumb className="q9-switch-thumb" />
    </SwitchControl>
  );
}
