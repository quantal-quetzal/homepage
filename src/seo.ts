import { publicationList } from "./data/publications.ts";

export type OpenGraphType = "profile" | "article";

interface RouteMetadata {
  title: string;
  description: string;
  lang: "de" | "en";
  locale: "de_DE" | "en_US";
  path: string;
  type?: OpenGraphType;
  imageUrl: string;
  imageAlt: string;
}

export interface SeoMetadata extends RouteMetadata {
  canonicalUrl: string;
  type: OpenGraphType;
}

// The www host is the canonical Netlify origin. The apex domain is currently a
// forwarding service that drops request paths, including the OG image path.
export const siteUrl = "https://www.felix-gehring.de";
const trainingImage = {
  imageUrl: `${siteUrl}/imgs/felix-gehring-og-fit.jpg`,
  imageAlt: "Felix Gehring – Personal Trainer für Schwimmen, Kraft und Athletik",
};

const defaultMetadata: RouteMetadata = {
  title: "Felix Gehring | Software & Personal Training",
  description:
    "Felix Gehring: Softwareentwickler und IT-Berater sowie Personal Trainer für Schwimmen, Kraft und Athletik.",
  lang: "de",
  locale: "de_DE",
  path: "/",
  imageUrl: `${siteUrl}/imgs/felix-gehring-og.jpg`,
  imageAlt: "Felix Gehring – Softwareentwickler und Personal Trainer",
};

const routeMetadata: Record<string, RouteMetadata> = {
  "/": defaultMetadata,
  "/software": {
    title: "Felix Gehring | Software Developer & IT Consultant",
    description:
      "Full-stack developer and IT consultant specializing in TypeScript, React, Java, AWS, AI integration, and pragmatic modernization.",
    lang: "en",
    locale: "en_US",
    path: "/software",
    imageUrl: `${siteUrl}/imgs/felix-gehring-og-dev.jpg`,
    imageAlt: "Felix Gehring – Full-stack software developer and IT consultant",
  },
  "/personal-training": {
    title: "Schwimmtraining & Personal Training in Ochtrup | Felix Gehring",
    description:
      "Individuelles Schwimmtraining in Ochtrup und Umgebung mit Felix Gehring. Schwimmtechnik verbessern, Kraft aufbauen und für den Triathlon trainieren.",
    lang: "de",
    locale: "de_DE",
    path: "/personal-training",
    ...trainingImage,
  },
  ...Object.fromEntries(
    publicationList.map((publication) => [
      publication.path,
      {
        title: `${publication.title} | Felix Gehring`,
        description: publication.description,
        lang: "de",
        locale: "de_DE",
        path: publication.path,
        type: "article",
        ...trainingImage,
      },
    ]),
  ),
};

export const socialRoutes = Object.keys(routeMetadata).filter(
  (pathname) => pathname !== "/",
);

function normalizePath(pathname: string) {
  pathname = pathname.replace(/\/index\.html$/, "/");
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
}

export function getSeoMetadata(pathname = "/"): SeoMetadata {
  const normalizedPath = normalizePath(pathname);
  const metadata = routeMetadata[normalizedPath] ?? defaultMetadata;

  return {
    ...metadata,
    canonicalUrl: `${siteUrl}${metadata.path === "/" ? "/" : metadata.path + "/"}`,
    type: metadata.type ?? "profile",
  };
}
