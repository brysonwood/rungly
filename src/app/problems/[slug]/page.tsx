import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProblemBySlug, problemSlugs } from "@/lib/data/problems";
import { Workspace } from "@/components/workspace/Workspace";

export function generateStaticParams() {
  return problemSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  if (!problem) return { title: "Problem not found" };
  return {
    title: problem.title,
    description: problem.summary,
  };
}

export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = getProblemBySlug(slug);
  if (!problem) notFound();
  return <Workspace key={problem.slug} problem={problem} />;
}
