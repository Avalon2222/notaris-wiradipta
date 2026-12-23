import { notFound } from "next/navigation";
import { Studio } from "@/components/Studio";

export const metadata = { title: "Studio", robots: { index: false, follow: false } };

/** Hanya untuk pengembangan: tempat memotret gambar diam adegan. */
export default function StudioPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Studio />;
}
