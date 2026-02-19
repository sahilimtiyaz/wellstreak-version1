import { BrandLoader } from "@/app/components/brand-loader";

export default function RootLoading() {
  return (
    <main className="min-h-[70vh] px-4 py-10 sm:px-6 sm:py-14">
      <BrandLoader title="Activating Well Streak" subtitle="Rendering secure workspace and live AI channels." centered />
    </main>
  );
}


