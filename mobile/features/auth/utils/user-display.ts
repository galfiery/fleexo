import { Translate } from "@/types/i18n";

type NamedUser = {
  alias?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
};

/** Accounts the backend anonymized on deletion (see account-deletion.ts there). */
export function isDeletedUser({ email }: NamedUser): boolean {
  return !!email?.endsWith("@deleted.invalid");
}

/** The alias's first letter when there is one, else first + last initials. */
export function getInitials(user: NamedUser): string {
  if (isDeletedUser(user)) return "?";
  const { alias, firstName, lastName } = user;
  if (alias) return alias.charAt(0).toUpperCase();
  const initials = (firstName?.charAt(0) ?? "") + (lastName?.charAt(0) ?? "");
  return initials.toUpperCase() || "?";
}

export function getDisplayName(user: NamedUser, t: Translate): string {
  if (isDeletedUser(user)) return t("common.deletedUser");
  const { alias, firstName, lastName } = user;
  return alias || [firstName, lastName].filter(Boolean).join(" ");
}
