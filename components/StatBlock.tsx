import { AnimatedValue } from "@/components/AnimatedValue";

export function StatBlock({
  value,
  label,
  className = "",
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const match = value.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const numericValue = match ? Number.parseFloat(match[1]) : 0;
  const suffix = match ? match[2] : "";
  const decimals = match?.[1].includes(".") ? 1 : 0;

  return (
    <div className={className}>
      <p
        aria-hidden="true"
        className="font-sans text-[2.35rem] font-normal leading-none tracking-[-0.04em] text-white sm:text-[2.55rem]"
      >
        <AnimatedValue
          value={numericValue}
          decimals={decimals}
          suffix={suffix}
        />
        <span className="ml-1 align-top font-mono text-[10px] text-white/40">*</span>
      </p>
      <span className="sr-only">{value}</span>
      <p className="mt-2.5 max-w-[9.5rem] font-mono text-[9px] uppercase leading-relaxed tracking-[0.18em] text-white/50">
        {label}
      </p>
    </div>
  );
}
