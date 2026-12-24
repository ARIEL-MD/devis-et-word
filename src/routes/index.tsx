import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { LEGACY_EDITOR_HTML } from "@/lib/legacy-editor-html";

const TITLE = "Texte vers Word et PDF — éditeur gratuit, sans compte";
const DESC =
  "Écris ou colle ton texte, mets-le en forme comme dans Word, puis télécharge-le en Word (.docx) ou en PDF. Gratuit, sans compte, tout reste sur ton appareil.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: "/css/style.css" },
      { rel: "stylesheet", href: "/css/legacy-fix.css" },
      { rel: "stylesheet", href: "/css/editor.css" },
    ],
  }),
  component: Index,
});

/* Scripts d'origine, chargés dans l'ordre après l'affichage de la page. */
const SCRIPTS = [
  "/vendor/jszip.min.js",
  "/vendor/jspdf.umd.min.js",
  "/js/util.js",
  "/js/sanitize.js",
  "/js/reader.js",
  "/js/docx-export.js",
  "/js/pdf-export.js",
  "/js/app.js",
  "/js/spell.js",
  "/js/ui.js",
];

declare global {
  interface Window {
    __twLoaded?: boolean;
  }
}

function Index() {
  useEffect(() => {
    if (window.__twLoaded) {
      // Les scripts ne peuvent s'exécuter qu'une fois par chargement de page.
      if (!document.getElementById("al")?.childElementCount) window.location.reload();
      return;
    }
    window.__twLoaded = true;
    for (const src of SCRIPTS) {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      document.body.appendChild(s);
    }
  }, []);
  return <div dangerouslySetInnerHTML={{ __html: LEGACY_EDITOR_HTML }} />;
}
