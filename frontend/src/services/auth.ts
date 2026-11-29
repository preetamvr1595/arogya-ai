export type AuthUser = {
  name: string;
  email: string;
  avatar?: string;
  provider?: "google" | "email" | "guest";
};

const AUTH_KEY = "arogya_auth_user";
const SPLASH_KEY = "arogya_splash_seen";

export const auth = {
  getUser: (): AuthUser | null => {
    try {
      const v = localStorage.getItem(AUTH_KEY);
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  },

  setUser: (u: AuthUser | null) => {
    try {
      if (u) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(u));
        sessionStorage.setItem(SPLASH_KEY, "1");
        // Also save name in contact prefs if empty
        const curContact = localStorage.getItem("arogya_contact");
        if (!curContact) {
          localStorage.setItem("arogya_contact", JSON.stringify({ name: u.name, phone: "" }));
        }
      } else {
        localStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem(SPLASH_KEY);
      }
    } catch {
      /* ignore */
    }
  },

  isLoggedIn: (): boolean => {
    return !!auth.getUser();
  },

  logout: () => {
    auth.setUser(null);
  },
};
