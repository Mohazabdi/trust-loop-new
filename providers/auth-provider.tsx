import { AuthContext } from "@/hooks/use-auth-context";
import { supabase } from "@/lib/mysupabase/supabase";
import type { Session } from "@supabase/supabase-js";
import {
  PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface MemberProfile {
  id: string;
  member_ref: string;
  auth_id: string;
  first_name: string;
  last_name: string;
  other_name: string | null;
  email: string;
  date_of_register: string;
  is_active: boolean;
}

export interface AuthClaims {
  sub: string;
  email: string | null;
}

const PROFILE_SELECT =
  "id, member_ref, auth_id, first_name, last_name, other_name, email, date_of_register, is_active";

function toClaims(session: Session | null): AuthClaims | null {
  if (!session?.user) return null;
  return {
    sub: session.user.id,
    email: session.user.email ?? null,
  };
}

async function fetchMemberProfile(
  userId: string
): Promise<MemberProfile | null> {
  const { data, error } = await supabase
    .from("members")
    .select(PROFILE_SELECT)
    .eq("auth_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as MemberProfile | null) ?? null;
}

export default function AuthProvider({ children }: PropsWithChildren) {
  const [claims, setClaims] = useState<AuthClaims | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const isMountedRef = useRef(true);
  const authResolvedRef = useRef(false);
  const [authResolved, setAuthResolved] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMountedRef.current) return;

      setClaims(toClaims(session));

      if (!authResolvedRef.current) {
        authResolvedRef.current = true;
        setAuthResolved(true);
      }

      if (event === "SIGNED_OUT") {
        setProfile(null);
        setError(null);
      }
    });

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authResolved) return;

    const userId = claims?.sub ?? null;

    if (!userId) {
      setProfile(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const nextProfile = await fetchMemberProfile(userId);
        if (!cancelled) setProfile(nextProfile);
      } catch (err) {
        if (!cancelled) {
          setProfile(null);
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authResolved, claims?.sub]);

  const refetchProfile = useCallback(async () => {
    const userId = claims?.sub;
    if (!userId) {
      setProfile(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const nextProfile = await fetchMemberProfile(userId);
      if (isMountedRef.current) setProfile(nextProfile);
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, [claims?.sub]);

  const value = useMemo(
    () => ({
      claims,
      profile,
      isLoading,
      isLoggedIn: !!claims,
      error,
      refetchProfile,
    }),
    [claims, profile, isLoading, error, refetchProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
