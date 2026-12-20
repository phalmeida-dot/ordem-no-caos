import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

function getAnonVisitorId(): string {
  const key = "onc_visitor_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

import { rememberModulePath } from "@/lib/app-entry";

export function usePageVisitTracker() {
  const location = useLocation();

  useEffect(() => {
    rememberModulePath(location.pathname);

    const track = async () => {
      // Use auth user_id if logged in, otherwise fall back to anonymous visitor id
      const { data: { session } } = await supabase.auth.getSession();
      const visitor_id = session?.user?.id ?? getAnonVisitorId();

      await supabase.from("page_visits").insert({
        page: location.pathname,
        visitor_id,
        user_agent: navigator.userAgent,
      } as any);
    };
    track();
  }, [location.pathname]);
}
