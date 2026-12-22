import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import App from "./App";
import { publications } from "./data/publications";
import PublicationPage from "./pages/PublicationPage";
import SoftwarePage from "./pages/SoftwarePage";
import TrainingPage from "./pages/TrainingPage";
import WelcomePage from "./pages/WelcomePage";
const CoachPage = lazy(() => import("./pages/CoachPage"));

const rootRoute = createRootRoute({
  component: App,
  notFoundComponent: WelcomePage,
});

const welcomeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: WelcomePage,
});

const softwareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/software",
  component: SoftwarePage,
});

const trainingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/personal-training",
  component: TrainingPage,
});

const coachRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/coach",
  component: () => <Suspense fallback={<p>Trainingswerkstatt wird geladen …</p>}><CoachPage /></Suspense>,
});

const dropoutPublicationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: publications.dropout.path,
  component: () => (
    <PublicationPage
      publication={publications.dropout}
      relatedPublication={publications.performance}
    />
  ),
});

const performancePublicationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: publications.performance.path,
  component: () => (
    <PublicationPage
      publication={publications.performance}
      relatedPublication={publications.dropout}
    />
  ),
});

const legacyIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/index.html",
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});

const routeTree = rootRoute.addChildren([
  welcomeRoute,
  softwareRoute,
  trainingRoute,
  coachRoute,
  dropoutPublicationRoute,
  performancePublicationRoute,
  legacyIndexRoute,
]);

export const router = createRouter({
  routeTree,
  trailingSlash: "preserve",
  // Without typed transitions the router would animate every navigation.
  defaultViewTransition: typeof CSS !== "undefined" &&
    CSS.supports("selector(:active-view-transition-type(training))") && {
    types: ({ fromLocation, toLocation, pathChanged }) => {
      if (
        !fromLocation ||
        !pathChanged ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return false;
      }

      // Publications already have their own entrance animation.
      const opening = fromLocation.pathname === "/";
      if (!opening && toLocation.pathname !== "/") return false;

      const profile = opening ? toLocation.pathname : fromLocation.pathname;
      const direction = opening ? "open-profile" : "close-profile";
      switch (profile.replace(/\/$/, "")) {
        case "/personal-training":
          return [direction, "training"];
        case "/software":
          return [direction, "software"];
        default:
          return false;
      }
    },
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
