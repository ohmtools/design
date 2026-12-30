import { type ComponentProps } from "@solidjs/web";
import * as InputPrimitive from "@ui-sdk/solid/input";
import { createEffect, merge, untrack } from "solid-js";

import { cn } from "~/lib/utils";
import { TYPED_LOOK } from "~/components/ui/field-look";

type InputProps = Omit<ComponentProps<typeof InputPrimitive.Input>, "class"> & {
  class?: string;
};

const PARTED = /^(date|datetime-local|month|number|time|week)$/;

const Input = (props: InputProps) => {
  let input: HTMLInputElement | undefined;
  const isParted = () => PARTED.test(String(props.type));
  const held = () => (isParted() ? props.value : undefined);
  const show = (value: string | undefined) => {
    if (input && value !== undefined && input.value !== value)
      input.value = value;
  };
  // Half typed such a field says `""`, and with that written back it would lose its other parts.
  // So what the app refuses stays until the field is left.
  createEffect(held, show);
  const leave = () => show(untrack(held));
  const listen = (one: HTMLInputElement) => {
    input = one;
    // Not `blur`: an app may take the value then.
    one.addEventListener("focusout", leave);
  };
  const own = merge(props, {
    get value() {
      return isParted() ? undefined : props.value;
    },
    get ref() {
      return [listen, props.ref];
    },
  });
  return (
    <InputPrimitive.Input
      {...own}
      class={cn(
        TYPED_LOOK,
        "h-9 min-h-9 min-w-0 py-1 disabled:pointer-events-none",
        "file:mr-2 file:h-6.5 file:rounded-sm file:border file:border-transparent file:bg-secondary file:px-2 file:text-sm file:font-medium file:text-secondary-foreground",
        // WebKit gives these fields a minimum width of its own: they ran out of their column.
        "[&[type=date]]:appearance-none [&[type=time]]:appearance-none [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:min-w-0 [&::-webkit-date-and-time-value]:text-start",
        props.class,
      )}
    />
  );
};

export { Input, type InputProps };
