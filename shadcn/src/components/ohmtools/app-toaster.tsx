import type { ComponentProps } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useStep } from "@/lib/ohmtools/steps";

const inset = (side: "top" | "bottom" | "left" | "right") =>
  `env(safe-area-inset-${side}, 0px)`;

// Within the window, however high a drawer is.
const ABOVE_BARS = `min(max(var(--bottom-bar, 0px) + 16px, ${inset("bottom")}), 100dvh - var(--front-toast-height, 0px) - max(16px, ${inset("top")}))`;
// Sonner takes the left one for both sides of a phone.
const MOBILE_SIDE = `max(16px, ${inset("left")}, ${inset("right")})`;

export function AppToaster(props: ComponentProps<typeof Toaster>) {
  const narrow = useStep() === "narrow";
  const bottom = (distance: string) =>
    narrow ? ABOVE_BARS : `max(${distance}, ${inset("bottom")})`;
  return (
    <Toaster
      position="bottom-right"
      offset={{ bottom: bottom("24px"), right: `max(24px, ${inset("right")})` }}
      mobileOffset={{
        bottom: bottom("16px"),
        left: MOBILE_SIDE,
        right: MOBILE_SIDE,
      }}
      {...props}
    />
  );
}
