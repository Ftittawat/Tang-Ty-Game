import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isSystemAdmin, sessionFromHeaders } from "@/lib/auth";

export type Viewer = {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  /** In ADMIN_EMAILS (the owner): can open /back-office. */
  isSystemAdmin: boolean;
};

/** The signed-in Google user for this request (deduped per request), or null. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const s = await sessionFromHeaders(await headers());
  if (!s) return null;
  const { id, name, email, image } = s.user;
  return { userId: id, name, email, image: image ?? null, isSystemAdmin: isSystemAdmin(email) };
});

/** Call at the top of every Server Action that needs a user: actions are public endpoints. */
export async function requireAuth() {
  const v = await getViewer();
  if (!v) throw new Error("Unauthorized");
  return v;
}

/** Back-office Server Actions: the owner (ADMIN_EMAILS) only. */
export async function requireOwner() {
  const v = await requireAuth();
  if (!v.isSystemAdmin) throw new Error("Forbidden");
  return v;
}

/** Back-office pages: everyone but the owner gets a plain 404, so the page doesn't seem to exist. */
export async function ownerPage() {
  const v = await getViewer();
  if (!v) redirect("/login");
  if (!v.isSystemAdmin) notFound();
  return v;
}
