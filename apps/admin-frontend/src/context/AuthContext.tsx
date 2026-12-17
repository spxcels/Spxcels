import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  getMe,
  isLogoutPending,
  login as loginApi,
  logout as logoutApi,
  type AdminUser,
} from "../api/auth";
import {
  AUTH_UNAUTHORIZED_EVENT,
  getAuthGeneration,
  invalidateAuthGeneration,
} from "../api/auth-session";

interface User {
  id: number;
  email: string;
  name: string;
  avatar: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logoutPending: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

function toAuthUser(admin: AdminUser): User {
  return {
    id: admin.id,
    email: admin.email,
    name: admin.name ?? "",
    avatar: admin.avatarUrl,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoutPending, setLogoutPending] =
    useState(false);

  // Clear local auth as soon as any authenticated request is rejected.
  // The shared auth generation is invalidated before this event fires.
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };

    window.addEventListener(
      AUTH_UNAUTHORIZED_EVENT,
      handleUnauthorized,
    );

    return () => {
      window.removeEventListener(
        AUTH_UNAUTHORIZED_EVENT,
        handleUnauthorized,
      );
    };
  }, []);

  // Restore the session from the httpOnly cookie on reload.
  useEffect(() => {
    let active = true;
    const generation = getAuthGeneration();

    const fetchUser = async () => {
      try {
        const admin = await getMe();

        if (
          !active ||
          generation !== getAuthGeneration()
        ) {
          return;
        }

        setUser(admin ? toAuthUser(admin) : null);
        setLoading(false);
      } catch {
        if (
          !active ||
          generation !== getAuthGeneration()
        ) {
          return;
        }

        setUser(null);
        setLoading(false);
      }
    };

    void fetchUser();

    return () => {
      active = false;
    };
  }, []);

  const refreshUser = async (): Promise<void> => {
    const generation = getAuthGeneration();
    const admin = await getMe();

    // Ignore a response that belongs to an older session.
    if (generation !== getAuthGeneration()) {
      return;
    }

    setUser(admin ? toAuthUser(admin) : null);
  };

  const login = async (
    email: string,
    password: string,
  ) => {
    const admin = await loginApi(email, password);

    // Ignore any session restore that was already in flight.
    invalidateAuthGeneration();
    setUser(toAuthUser(admin));
    setLoading(false);
  };

  const logout = async (): Promise<boolean> => {
    // Invalidate pending session checks before clearing local state.
    invalidateAuthGeneration();
    setUser(null);
    setLoading(false);
    setLogoutPending(true);

    try {
      return await logoutApi();
    } catch {
      // The local session is already cleared; report that the
      // server-side logout did not complete.
      return false;
    } finally {
      // The API layer is the source of truth for the pending request.
      setLogoutPending(isLogoutPending());
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        logoutPending,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      "useAuth must be inside AuthProvider",
    );
  }

  return ctx;
};
