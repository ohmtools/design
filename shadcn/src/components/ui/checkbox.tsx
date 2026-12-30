import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn } from "@/lib/utils";
import { CheckIcon, MinusIcon } from "lucide-react";

function Checkbox({
  ref: appRef,
  className,
  ...props
}: CheckboxPrimitive.Root.Props) {
  // Base UI does not hear of a reset: built anew, it begins with the value the form sends again.
  const [resets, setResets] = React.useState(0);
  const ref = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(appRef, () => ref.current!, [resets]);
  React.useEffect(() => {
    const onReset = (event: Event) => {
      if (!event.defaultPrevented && event.target === ref.current?.form)
        setResets((count) => count + 1);
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, []);
  return (
    <CheckboxPrimitive.Root
      // A locked `<fieldset>` locks a button, but not Base UI's own `span`.
      nativeButton
      render={<button />}
      key={resets}
      ref={ref}
      data-slot="checkbox"
      className={cn(
        // The border is all there is to see of an empty box, and shadcn's was not seen at 1.3:1.
        // This one has 3.1:1 or more on every ground, the glass included (WCAG 1.4.11 asks for
        // 3:1); an invalid one is red in full in dark mode, too.
        // No `peer`: a disabled one dimmed every later label.
        "border-foreground/50 dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary aria-invalid:aria-checked:border-primary aria-invalid:border-destructive focus-visible:border-foreground focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 flex size-4 items-center justify-center rounded-[4px] border shadow-xs transition-shadow group-has-disabled/field:opacity-50 focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-foreground/50 group-has-[:focus-visible]/field-label:data-checked:border-primary relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="[&>svg]:size-3.5 grid place-content-center text-current transition-none"
        // From Base UI's state, not the prop: it also knows a `CheckboxGroup`'s `parent`.
        render={(indicatorProps, { indeterminate }) => (
          <span {...indicatorProps}>
            {indeterminate ? <MinusIcon /> : <CheckIcon />}
          </span>
        )}
      />
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
