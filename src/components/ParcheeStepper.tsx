import { Check } from 'lucide-react';

interface ParcheeStepperProps {
  activeStep: 1 | 2 | 3 | 4;
}

const STEPS = [
  { step: 1, label: 'Speak' },
  { step: 2, label: 'Confirm' },
  { step: 3, label: 'WhatsApp' },
  { step: 4, label: 'Settle' },
] as const;

export function ParcheeStepper({ activeStep }: ParcheeStepperProps) {
  return (
    <nav aria-label="Parchee progress" className="w-full py-2.5 px-4 bg-paper border-b border-paper-border">
      <ol className="flex items-center justify-between max-w-md mx-auto">
        {STEPS.map((item, idx) => {
          const isCompleted = item.step < activeStep;
          const isCurrent = item.step === activeStep;
          const isLast = idx === STEPS.length - 1;

          return (
            <li key={item.step} className={`flex items-center ${isLast ? '' : 'flex-1'}`}>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                    isCompleted
                      ? 'bg-emerald-confirm text-white'
                      : isCurrent
                        ? 'bg-paper-accent text-white ring-4 ring-paper-accent/20'
                        : 'bg-paper-elevated text-on-paper-muted border border-paper-border'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : item.step}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    isCurrent
                      ? 'text-on-paper font-bold'
                      : isCompleted
                        ? 'text-emerald-confirm'
                        : 'text-on-paper-muted'
                  }`}
                >
                  {item.label}
                </span>
              </div>
              {!isLast && (
                <div
                  className={`mx-2 h-[2px] flex-1 rounded-full transition-colors ${
                    isCompleted ? 'bg-emerald-confirm' : 'bg-paper-border'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
