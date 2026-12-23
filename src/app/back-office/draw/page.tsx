import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/app-nav";
import { DrawManager } from "@/components/draw-manager";
import { listPeople, listTurns } from "@/lib/draw-store";
import { ownerPage } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "จับสลาก · หลังบ้าน · Tang-Ty Game" };

/** Owner only: who is in the draw, their families, and the reset for a new round. */
export default async function DrawAdminPage() {
  await ownerPage();
  return (
    <>
      <PageTitle
        title="จับสลาก"
        subtitle={
          <>
            รายชื่อของหน้า{" "}
            <Link href="/draw" target="_blank" className="font-medium text-sky-600 hover:underline">/draw</Link>
            {" "}ใครมีลิงก์ก็เข้าและกดจับได้โดยไม่ต้อง login
          </>
        }
      />
      <DrawManager people={listPeople()} turns={listTurns()} />
    </>
  );
}
