import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { renderToString } from "react-dom/server";
import { router } from "./router";

export async function renderTrainingPage() {
  router.update({
    history: createMemoryHistory({ initialEntries: ["/personal-training/"] }),
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}
