import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { InstallPrompt } from "~/components/pwa/InstallPrompt";
import { cdnCacheMiddleware } from "~/lib/cdn-cache";
import { posthog } from "~/lib/posthog.client";
import { posthogMiddleware } from "~/lib/posthog-middleware";
import { RegisterPWA } from "~/components/pwa/RegisterPWA";
import { SITE_NAME } from "~/lib/seo";
import { Toaster } from "~/components/ui/sonner";
import type { Route } from "./+types/root";
import "./app.css";

export const middleware: Route.MiddlewareFunction[] = [
  cdnCacheMiddleware,
  posthogMiddleware,
];

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
  { rel: "manifest", href: "/manifest.webmanifest" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon-180x180.png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="default"
        />
        <meta name="apple-mobile-web-app-title" content="João Tem" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <RegisterPWA />
        <InstallPrompt />
        <Toaster richColors closeButton position="top-right" />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Algo deu errado";
  let details = "Ocorreu um erro inesperado. Tente novamente em instantes.";
  let stack: string | undefined;

  posthog?.captureException(error);

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Página não encontrada" : "Erro";
    details =
      error.status === 404
        ? "Este endereço não existe ou o negócio não está mais disponível no João Tem."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <title>{`${message} | ${SITE_NAME}`}</title>
      <h1 className="text-2xl font-semibold tracking-tight">{message}</h1>
      <p className="mt-2 text-muted-foreground">{details}</p>
      <nav className="mt-6 flex flex-wrap gap-4 text-sm font-medium">
        <Link to="/negocios" className="text-primary underline-offset-4 hover:underline">
          Ver todos os negócios
        </Link>
        <Link to="/#categorias" className="text-primary underline-offset-4 hover:underline">
          Ver categorias
        </Link>
        <Link to="/" className="text-primary underline-offset-4 hover:underline">
          Página inicial
        </Link>
      </nav>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
