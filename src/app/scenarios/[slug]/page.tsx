import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getScenarioBySlug, scenarios } from "@/lib/data/scenarios";
import { ScenarioWorkspace } from "@/components/scenario/ScenarioWorkspace";

export function generateStaticParams() {
  return scenarios.map((scenario) => ({ slug: scenario.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const scenario = getScenarioBySlug(slug);
  if (!scenario) return { title: "Scenario not found" };
  return { title: scenario.title, description: scenario.summary };
}

export default async function ScenarioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const scenario = getScenarioBySlug(slug);
  if (!scenario) notFound();
  return <ScenarioWorkspace key={scenario.slug} scenario={scenario} />;
}
