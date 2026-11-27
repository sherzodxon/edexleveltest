import { notFound } from "next/navigation";
import { getSubject, getSubjects } from "@/lib/data";
import { TestScreen } from "./TestScreen";

export function generateStaticParams() {
  return getSubjects().map((s) => ({ subject: s.id }));
}

export default async function Page({ params }: PageProps<"/test/[subject]">) {
  const { subject } = await params;
  if (!getSubject(subject)) notFound();
  return <TestScreen subjectId={subject} />;
}
