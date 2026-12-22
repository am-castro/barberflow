"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export const PARTNER_REF_STORAGE_KEY = "navalhete_ref_partner";
export const INVITE_REF_STORAGE_KEY = "navalhete_ref_invite";

export function ReferralTracker() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const partner = (searchParams.get("partner") ?? "").trim().toUpperCase();
    const invite = (searchParams.get("invite") ?? "").trim().toUpperCase();

    try {
      if (partner && /^[A-Z0-9_-]{3,32}$/.test(partner)) {
        localStorage.setItem(PARTNER_REF_STORAGE_KEY, partner);
        localStorage.removeItem(INVITE_REF_STORAGE_KEY);
      } else if (invite && /^[A-Z0-9_-]{3,32}$/.test(invite)) {
        localStorage.setItem(INVITE_REF_STORAGE_KEY, invite);
        localStorage.removeItem(PARTNER_REF_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [searchParams]);

  return null;
}
