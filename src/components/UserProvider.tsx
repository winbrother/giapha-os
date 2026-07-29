"use client";

import { postgrestClient } from "@/lib/postgrest";
import { Profile } from "@/types";
import { createContext, useContext, ReactNode, useMemo } from "react";

interface UserState {
  user: { id: string; email: string };
  profile: Profile;
  isAdmin: boolean;
  isEditor: boolean;
  loading: boolean;
}

const defaultUser = { id: "default", email: "admin@local" };
const defaultProfile: Profile = {
  id: "default",
  role: "admin",
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const UserContext = createContext<UserState | undefined>(undefined);

export function UserProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <UserContext.Provider
      value={{
        user: defaultUser,
        profile: defaultProfile,
        isAdmin: true,
        isEditor: true,
        loading: false,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
