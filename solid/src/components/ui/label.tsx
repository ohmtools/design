import { type ComponentProps } from "@solidjs/web";

import { cn } from "~/lib/utils";

type LabelProps = ComponentProps<"label">;

const Label = (props: LabelProps) => (
  <label
    data-slot="label"
    {...props}
    class={cn(
      "gap-2 text-sm leading-none font-medium wrap-anywhere group-data-[disabled=true]:opacity-50 flex items-center select-none group-data-[disabled=true]:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:*:opacity-100",
      props.class,
    )}
  />
);

export { Label, type LabelProps };
