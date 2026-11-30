"use client";

import { useEffect, useState } from "react";

export default function AdminCMS() {
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    document.body.classList.add("protronic-cms");

    const configLink = document.createElement("link");
    configLink.href = "/admin/config.yml";
    configLink.type = "text/yaml";
    configLink.rel = "cms-config-url";
    document.head.appendChild(configLink);

    const style = document.createElement("style");
    style.textContent = `
      body.protronic-cms > header,
      body.protronic-cms > footer {
        display: none;
      }
      body.protronic-cms > main {
        margin: 0;
        min-height: 100vh;
      }
    `;
    document.head.appendChild(style);

    const script = document.createElement("script");
    script.src = "/vendor/decap-cms/3.18.0/dist/decap-cms.js";
    script.async = true;
    script.onerror = () => setLoadError(true);
    document.body.appendChild(script);

    return () => {
      document.body.classList.remove("protronic-cms");
      configLink.remove();
      style.remove();
      script.remove();
    };
  }, []);

  return (
    <>
      <div id="nc-root" />
      {loadError && <p role="alert">Impossible de charger Decap CMS. Vérifiez votre connexion, puis réessayez.</p>}
    </>
  );
}
