import { notFound } from "next/navigation";

/** Sends unknown URLs to the localized 404 instead of Next's bare one. */
export default function UnknownPage() {
  notFound();
}
