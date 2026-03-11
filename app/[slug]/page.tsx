import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoLandingPageView } from "@/app/components/seo-landing-page";
import { getLandingCanonicalUrl, getSeoLandingPage } from "@/lib/seo-expansion";

type SeoLandingRouteProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 604800;

export async function generateMetadata(props: SeoLandingRouteProps): Promise<Metadata> {
  const { slug } = await props.params;
  const page = getSeoLandingPage(slug);

  if (!page) {
    return {};
  }

  const canonical = getLandingCanonicalUrl(page.slug);

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: {
      canonical,
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonical,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
    },
  };
}

export default async function SeoLandingRoute(props: SeoLandingRouteProps) {
  const { slug } = await props.params;
  const page = getSeoLandingPage(slug);

  if (!page) {
    notFound();
  }

  return <SeoLandingPageView page={page} />;
}
