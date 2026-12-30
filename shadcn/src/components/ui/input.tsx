import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

const PARTED = ["date", "time", "datetime-local", "month", "week"];

function Input({
  className,
  type,
  value,
  onChange,
  onBlur,
  ...props
}: React.ComponentProps<"input">) {
  // A date is empty until all its parts are typed. While the app keeps its own instead, React would
  // write that back between two keys, so the app's shows again only once the field is left.
  const [skipped, setSkipped] = React.useState<typeof value>();
  return (
    <InputPrimitive
      type={type}
      value={skipped !== undefined && skipped === value ? "" : value}
      onChange={(event) => {
        const isEmpty = event.target.value === "";
        setSkipped(isEmpty && PARTED.includes(type ?? "") ? value : undefined);
        onChange?.(event);
      }}
      onBlur={(event) => {
        setSkipped(undefined);
        onBlur?.(event);
      }}
      data-slot="input"
      className={cn(
        // 16px on a phone on its side, too, which is wider than `md:`: iOS zooms in on less.
        // Date and time without their native look: WebKit's own minimum size ignored the field's,
        // and two side by side ran into each other and out of a dialog on an iPad.
        "dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 h-9 rounded-md border bg-transparent px-2.5 py-1 text-base shadow-xs transition-[color,box-shadow] file:h-7 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 md:text-sm short:pointer-coarse:text-base w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&[type=date]]:appearance-none [&[type=time]]:appearance-none [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:min-w-0 [&::-webkit-date-and-time-value]:text-start",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
