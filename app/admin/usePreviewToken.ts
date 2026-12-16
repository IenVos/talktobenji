"use client";

import { useEffect, useState } from "react";

/**
 * Haalt het preview-token veilig op via een geauthenticeerde API-route.
 * Het token zit NIET in de client-bundle (geen NEXT_PUBLIC); alleen een
 * ingelogde admin (admin_session-cookie) krijgt het terug. Zolang het nog
 * laadt is het een lege string, waardoor een preview-link pas werkt als het
 * token binnen is (milliseconden).
 */
export function usePreviewToken(): string {
  const [token, setToken] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/preview-token")
      .then((r) => (r.ok ? r.json() : { token: "" }))
      .then((d) => {
        if (active) setToken(typeof d?.token === "string" ? d.token : "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return token;
}
