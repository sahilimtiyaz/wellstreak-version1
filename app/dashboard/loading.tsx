import { BrandLoader } from "@/app/components/brand-loader";

export default function DashboardLoading() {
  return (
    <main className="min-h-[72vh] px-4 py-10 sm:px-6 sm:py-14">
      <BrandLoader
        title="Opening Command Center"
        subtitle="Loading workspace state, analytics signals, and active AI employees."
        centered
      />
    </main>
  );
}
