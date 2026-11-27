import { notFound } from "next/navigation";
import { getSubject, getSubjects } from "@/lib/data";
import { IntroScreen } from "./IntroScreen";

export function generateStaticParams() {
  return getSubjects().map((s) => ({ subject: s.id }));
}

export default async function Page({ params }: PageProps<"/intro/[subject]">) {
  const { subject } = await params;
  if (!getSubject(subject)) notFound();
  return <IntroScreen subjectId={subject} />;
}
