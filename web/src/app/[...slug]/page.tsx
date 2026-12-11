import { redirect } from "next/navigation";

/** Catch-all: redirect every route to the coming soon page. */
export default function CatchAll() {
  redirect("/");
}
