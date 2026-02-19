"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLoader } from "@/app/components/brand-loader";
import { invalidateClientCompanyContextCache } from "@/lib/client-context";
import { supabase } from "@/lib/supabase";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

function getParam(name: string) {
  if (typeof window === "undefined") {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function fallbackEmail(id: string, email?: string | null) {
  if (email && email.length > 0) {
    return email;
  }
  return `${id}@wellstreak.local`;
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const handleCallback = async () => {
      try {
        const nextPath = getParam("next") || "/dashboard";
        const code = getParam("code");
        const oauthError = getParam("error_description") || getParam("error");

        if (oauthError) {
          if (active) {
            setError(decodeURIComponent(oauthError));
          }
          return;
        }

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            if (active) {
              setError(exchangeError.message);
            }
            return;
          }
        }

        const { data: userResult, error: userError } = await supabase.auth.getUser();
        if (userError || !userResult.user) {
          if (active) {
            setError(userError?.message || "Authentication session not found.");
          }
          return;
        }

        const user = userResult.user;
        const fullName =
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : user.email?.split("@")[0] || "Workspace Owner";

        const createUserResponse = await fetch("/api/users/create", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-user-id": user.id },
          body: JSON.stringify({
            id: user.id,
            email: fallbackEmail(user.id, user.email),
            fullName,
            role: "owner",
          }),
        });

        if (!createUserResponse.ok) {
          const withEmail = await supabase.from("users").upsert(
            buildUserProfilePayload({
              id: user.id,
              email: fallbackEmail(user.id, user.email),
              fullName,
              role: "owner",
              includeEmail: true,
            }),
            { onConflict: "id" },
          );

          if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
            const withoutEmail = await supabase.from("users").upsert(
              buildUserProfilePayload({
                id: user.id,
                fullName,
                role: "owner",
                includeEmail: false,
              }),
              { onConflict: "id" },
            );

            if (withoutEmail.error) {
              throw new Error(withoutEmail.error.message || "Failed to create user profile.");
            }
          } else if (withEmail.error) {
            const payload = (await createUserResponse.json().catch(() => ({}))) as {
              error?: { message?: string; details?: string };
            };
            throw new Error(
              payload.error?.details ||
                withEmail.error.message ||
                payload.error?.message ||
                "Failed to create user profile.",
            );
          }
        }

        const bootstrapResponse = await fetch("/api/company/bootstrap", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-user-id": user.id },
          body: JSON.stringify({
            userId: user.id,
            email: user.email,
            fullName,
            restoreOnly: true,
          }),
        });

        let companyId: string | null = null;
        if (bootstrapResponse.ok) {
          const payload = (await bootstrapResponse.json().catch(() => null)) as
            | { data?: { companyId?: string } }
            | null;
          companyId = payload?.data?.companyId ?? null;
        }

        if (!companyId) {
          const { data: profile } = await supabase
            .from("users")
            .select("company_id")
            .eq("id", user.id)
            .maybeSingle();
          companyId = profile?.company_id ?? null;
        }

        invalidateClientCompanyContextCache();

        if (!companyId && nextPath.startsWith("/dashboard")) {
          router.replace("/signup");
          return;
        }

        router.replace(companyId ? nextPath : "/signup");
      } catch (callbackError) {
        if (active) {
          setError(callbackError instanceof Error ? callbackError.message : "Failed to complete sign-in.");
        }
      }
    };

    void handleCallback();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen px-6 py-12 text-white">
      <BrandLoader title="Completing Sign-In" subtitle="Finalizing secure session and workspace context." centered />
      {error ? (
        <div className="mx-auto mt-6 w-full max-w-lg rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}
    </div>
  );
}


