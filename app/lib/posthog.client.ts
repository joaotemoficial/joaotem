import type { PostHog } from "posthog-js";

type Call = (client: PostHog) => void;

let client: PostHog | undefined;
const pending: Call[] = [];

function run(call: Call) {
  if (client) call(client);
  else pending.push(call);
}

export const posthog = {
  capture: (...args: Parameters<PostHog["capture"]>) =>
    run((c) => c.capture(...args)),
  identify: (...args: Parameters<PostHog["identify"]>) =>
    run((c) => c.identify(...args)),
  captureException: (...args: Parameters<PostHog["captureException"]>) =>
    run((c) => c.captureException(...args)),
};

export async function loadPostHog() {
  const { default: loaded } = await import("posthog-js");
  loaded.init(import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN, {
    api_host: "/ingest",
    ui_host: import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
    defaults: "2026-01-30",
    __add_tracing_headers: [window.location.host, "localhost"],
  });
  client = loaded;
  for (const call of pending.splice(0)) call(loaded);
}
