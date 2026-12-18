import { redirect } from "next/navigation";

/** Only one game so far. */
export default function Home() {
  redirect("/bingo");
}
