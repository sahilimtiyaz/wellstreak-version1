export type WorkspaceRole = "owner" | "admin" | "member";

type MaybeMessage = {
  message?: string | null;
};

export function isUsersEmailColumnMissing(error: unknown) {
  const message =
    typeof error === "string"
      ? error
      : typeof error === "object" && error !== null
        ? ((error as MaybeMessage).message ?? "")
        : "";

  const normalized = message.toLowerCase();
  return normalized.includes("schema cache") && normalized.includes("users") && normalized.includes("email");
}

export function buildUserProfilePayload(params: {
  id: string;
  fullName: string;
  role?: WorkspaceRole;
  email?: string | null;
  includeEmail: boolean;
}) {
  return {
    id: params.id,
    ...(params.includeEmail ? { email: params.email ?? `${params.id}@wellstreakai.local` } : {}),
    full_name: params.fullName,
    role: params.role ?? "owner",
  };
}

