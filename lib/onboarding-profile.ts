type MaybeMessage = {
  message?: string | null;
};

function normalizeMessage(error: unknown) {
  if (typeof error === "string") {
    return error.toLowerCase();
  }

  if (typeof error === "object" && error !== null) {
    return ((error as MaybeMessage).message ?? "").toLowerCase();
  }

  return "";
}

export function isOnboardingProfilesMissing(error: unknown) {
  const message = normalizeMessage(error);
  if (!message.includes("onboarding_profiles")) {
    return false;
  }

  return (
    message.includes("schema cache") ||
    message.includes("could not find the table") ||
    message.includes("relation") ||
    message.includes("does not exist")
  );
}
