import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleLayout } from "@/components/article-layout";
import { SeoJsonLd } from "@/components/seo-json-ld";
import { articles, getArticle } from "@/lib/articles";
import { articleJsonLd, articlePreviewImage, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

// Short titles keep the page title under 60 characters.
const shortTitles: Record<string, string> = {
  "reinforcement-learning-maintenance-planning": "RL for Maintenance Planning",
  "machine-learning": "Machine Learning for Reliability",
  "integer-programming": "Integer Programming for Planning",
  "maintenance-management": "Maintenance Management Systems",
  "transformer-gan-autoencoder-intrusion-detection": "Transformer, GAN, and Autoencoder IDS",
  "attack-detection-as-a-decision-problem": "Attack Detection as a Decision Problem",
};

const descriptions: Record<string, string> = {
  "reinforcement-learning-maintenance-planning": "Ahmad Salehiyan explains reinforcement learning for maintenance: states, rewards, POMDPs, fleet constraints, and a worked cost example.",
  "machine-learning": "A practical guide to supervised, unsupervised, and reinforcement learning in reliability work, with references.",
  "integer-programming": "Integer programming formulations and classical methods for planning, allocation, and scheduling, with references.",
  "maintenance-management": "How to build maintenance systems around service level, work-order quality, and CMMS use, with references.",
  "transformer-gan-autoencoder-intrusion-detection": "Draft. What a Transformer, a GAN, and an autoencoder each do in a hybrid intrusion detection model for IIoT systems.",
  "attack-detection-as-a-decision-problem": "Draft. False data injection detection in smart water systems with a Transformer encoder and a reinforcement learning agent.",
};

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const article = getArticle((await params).slug);
  if (!article) return { title: "Page not found | Ahmad Salehiyan" };
  return pageMetadata({
    title: `${shortTitles[article.slug] || article.title} | Ahmad Salehiyan`,
    description: descriptions[article.slug] || article.summary.slice(0, 150),
    path: `/insights/${article.slug}`,
    type: "article",
    noindex: Boolean(article.draft),
    image: articlePreviewImage(article),
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
  });
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const article = getArticle((await params).slug);
  if (!article) notFound();

  return (
    <>
      <SeoJsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Writing", path: "/insights" },
            { name: shortTitles[article.slug] || article.title, path: `/insights/${article.slug}` },
          ]),
          articleJsonLd(article),
        ]}
      />
      <ArticleLayout article={article} />
    </>
  );
}
