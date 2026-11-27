import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

type AccordionItem = {
  value: string;
  title: ReactNode;
  content: ReactNode;
};

type AccordionProps = {
  items: AccordionItem[];
  label: string;
  className?: string;
  exclusive?: boolean;
  defaultOpen?: string;
};

export function Accordion({
  items,
  label,
  className,
  exclusive = true,
  defaultOpen,
}: AccordionProps) {
  return (
    <div className={cn("ui-accordion", className)} aria-label={label}>
      {items.map((item) => (
        <details
          className="ui-accordion-item"
          key={item.value}
          name={exclusive ? label : undefined}
          open={item.value === defaultOpen}
        >
          <summary className="ui-accordion-trigger">
            <span>{item.title}</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div className="ui-accordion-content">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
