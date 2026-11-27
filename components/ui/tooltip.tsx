import type { ReactNode } from "react";
import { cn } from "cn";

type TooltipProps = {
  children: ReactNode;
  label: string;
  className?: string;
};

export function Tooltip({ children, label, className }: TooltipProps) {
  return (
    <span className={cn("ui-tooltip", className)} title={label}>
      <span className="ui-tooltip-trigger">{children}</span>
      <span className="ui-tooltip-content" role="tooltip">
        {label}
      </span>
    </span>
  );
}
