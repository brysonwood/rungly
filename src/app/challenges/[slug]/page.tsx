import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { challenges, getChallengeBySlug } from "@/lib/data/challenges";
import { ChallengeDetail } from "@/components/challenges/ChallengeDetail";

export function generateStaticParams() {
  return challenges.map((challenge) => ({ slug: challenge.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const challenge = getChallengeBySlug(slug);
  if (!challenge) return { title: "Challenge not found" };
  return { title: challenge.title, description: challenge.summary };
}

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const challenge = getChallengeBySlug(slug);
  if (!challenge) notFound();
  return <ChallengeDetail key={challenge.slug} challenge={challenge} />;
}
