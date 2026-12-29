const TICKER_ITEMS = [
  "AWS EU-SOUTH-2",
  "TERRAFORM HCL",
  "ZERO CLIENT SECRETS",
  "SERVERLESS COMPUTE",
  "ORIGIN ACCESS CONTROL",
  "COGNITO JWT",
  "NODE.JS & C++",
  "PAY-PER-REQUEST DYNAMODB",
];

function TickerGroup({ ariaHidden }: { ariaHidden?: boolean }) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="flex shrink-0 items-center gap-8 pr-8"
    >
      {TICKER_ITEMS.map((item) => (
        <span
          key={item}
          className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground"
        >
          <span>{item}</span>
          <span
            aria-hidden="true"
            className="h-1 w-1 shrink-0 bg-cloud-amber"
          />
        </span>
      ))}
    </div>
  );
}

export function ArchitecturalTicker() {
  return (
    <div
      aria-label="Core architecture highlights"
      className="ticker-wrap flex h-11 w-full items-center overflow-hidden border-t border-border/80 bg-background"
    >
      <div className="ticker-track">
        <TickerGroup />
        <TickerGroup ariaHidden />
      </div>
    </div>
  );
}
