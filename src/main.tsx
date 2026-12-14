import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "./router";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root was not found");
}

// A static directory index may also be opened by its full filename.
const { pathname, search, hash } = window.location;
if (pathname.endsWith("/index.html")) {
  router.history.replace(pathname.slice(0, -"index.html".length) + search + hash);
}

const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

if (rootElement.hasChildNodes()) {
  // Match TanStack's server-side suspense boundaries before hydrating.
  router.ssr = { manifest: undefined };
  await router.load();
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
