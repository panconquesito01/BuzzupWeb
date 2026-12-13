"use client";
import * as Select from "@radix-ui/react-select";
import { Children, isValidElement, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
type OptionProps = {
  value: string;
  children: ReactNode;
  disabled?: boolean;
  lang?: string;
};
export function SelectField({
  value,
  onValueChange,
  children,
  id,
  name,
  disabled,
  required = false,
  compact = false,
  ...aria
}: {
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
  id?: string;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  compact?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}) {
  const options = Children.toArray(children).filter(
    isValidElement<OptionProps>,
  );
  const selected = options.find(
    (option) => String(option.props.value) === value,
  );
  return (
    <Select.Root
      value={value}
      onValueChange={onValueChange}
      name={name}
      disabled={disabled}
      required={required}
    >
      <Select.Trigger
        id={id}
        className={`select-trigger ${compact ? "select-compact" : ""}`}
        {...aria}
      >
        <span className="select-value">
          <Select.Value>{selected?.props.children}</Select.Value>
        </span>
        <Select.Icon>
          <ChevronDown size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          data-select-popup
          className="select-content"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          onEscapeKeyDown={(e) => e.stopPropagation()}
        >
          <Select.ScrollUpButton className="select-scroll">
            <ChevronUp size={16} />
          </Select.ScrollUpButton>
          <Select.Viewport className="select-viewport">
            {options.map((option) => (
              <Select.Item
                className="select-option"
                key={option.props.value}
                value={String(option.props.value)}
                disabled={option.props.disabled}
                textValue={
                  typeof option.props.children === "string"
                    ? option.props.children
                    : undefined
                }
                lang={option.props.lang}
              >
                <Select.ItemText>{option.props.children}</Select.ItemText>
                <Select.ItemIndicator className="select-indicator">
                  <Check size={16} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="select-scroll">
            <ChevronDown size={16} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
