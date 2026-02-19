type BrandLoaderProps = {
  title?: string;
  subtitle?: string;
  centered?: boolean;
  compact?: boolean;
};

export function BrandLoader({
  title = "Loading Well Streak AI",
  subtitle = "Synchronizing secure workspace context.",
  centered = false,
  compact = false,
}: BrandLoaderProps) {
  return (
    <div className={centered ? "grid min-h-[58vh] place-items-center" : ""}>
      <div className={`glass-card mx-auto w-full ${compact ? "max-w-sm p-4" : "max-w-lg p-6 sm:p-8"} text-center`}>
        <div className={`brand-loader ${compact ? "scale-90" : ""}`}>
          <span className="brand-loader-ring brand-loader-ring-a" />
          <span className="brand-loader-ring brand-loader-ring-b" />
          <span className="brand-loader-core" />
          <span className="brand-loader-beam brand-loader-beam-a" />
          <span className="brand-loader-beam brand-loader-beam-b" />
        </div>
        <h1 className="mt-4 font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{title}</h1>
        <p className="mt-2 text-sm muted">{subtitle}</p>
      </div>
    </div>
  );
}


