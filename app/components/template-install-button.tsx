"use client";

import { useRouter } from "next/navigation";
import { PENDING_TEMPLATE_INSTALL_KEY } from "@/lib/growth-distribution";
import { supabase } from "@/lib/supabase";

type TemplateInstallButtonProps = {
  slug: string;
  label?: string;
};

export function TemplateInstallButton({ slug, label = "Install Template" }: TemplateInstallButtonProps) {
  const router = useRouter();

  const handleInstall = async () => {
    window.localStorage.setItem(
      PENDING_TEMPLATE_INSTALL_KEY,
      JSON.stringify({
        slug,
        createdAt: new Date().toISOString(),
      }),
    );

    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      router.push("/dashboard/automation");
      return;
    }

    router.push("/login");
  };

  return (
    <button type="button" className="btn-brand px-4 py-2 text-sm font-semibold" onClick={() => void handleInstall()}>
      {label}
    </button>
  );
}
