import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

import { loadPostHog } from "~/lib/posthog.client";

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter />
    </StrictMode>,
  );
});

if ("requestIdleCallback" in window) requestIdleCallback(loadPostHog);
else setTimeout(loadPostHog, 1);
