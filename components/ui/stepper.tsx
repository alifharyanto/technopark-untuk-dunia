import { Check } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";

type Step = {
  label: string;
  description?: ReactNode;
};

type StepperProps = {
  steps: Step[];
  currentStep: number;
  label?: string;
  className?: string;
};

export function Stepper({
  steps,
  currentStep,
  label = "Tahapan",
  className,
}: StepperProps) {
  return (
    <ol
      className={cn("ui-stepper", className)}
      aria-label={label}
      style={{ "--step-count": steps.length } as CSSProperties}
    >
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const complete = stepNumber < currentStep;
        const current = stepNumber === currentStep;
        return (
          <li
            className={cn("ui-stepper-item", complete && "is-complete", current && "is-current")}
            key={`${stepNumber}-${step.label}`}
            aria-current={current ? "step" : undefined}
          >
            <span className="ui-stepper-marker" aria-hidden="true">
              {complete ? <Check size={15} /> : stepNumber}
            </span>
            <span className="ui-stepper-copy">
              <strong>{step.label}</strong>
              {step.description && <span>{step.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
