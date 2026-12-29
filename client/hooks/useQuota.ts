import { useCallback, useEffect, useState } from "react";

import type { Quota } from "../../shared/quota.js";

export function useQuota() {
  const [quota, setQuota] = useState<Quota | null>(null);

  const refreshQuota = useCallback(() => {
    void fetch("/api/quota")
      .then((response) => (response.ok ? response.json() : null))
      .then((next) => next && setQuota(next))
      .catch(() => {});
  }, []);

  useEffect(refreshQuota, [refreshQuota]);

  return { quota, setQuota, refreshQuota };
}
