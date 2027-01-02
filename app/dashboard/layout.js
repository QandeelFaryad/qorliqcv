"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { flushSync } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import DashboardSidebar from "@/components/customer-dashboard/DashboardSidebar";
import DashboardHeader from "@/components/customer-dashboard/DashboardHeader";

import "./dashboard.css";

/* =========================================
   CONFIGURATION
========================================= */

const THEME_STORAGE_KEY = "qorliq-dashboard-theme";

const demoUser = {
  name: "Qorliq Customer",
  email: "customer@example.com",
  avatar: "",
  planName: "6-Month Professional",
};

const demoNotifications = [
  {
    id: "notification-1",
    title: "CV updated successfully",
    message: "Your Senior Executive CV was updated and saved.",
    time: "10 minutes ago",
    read: false,
  },
  {
    id: "notification-2",
    title: "PDF download completed",
    message: "Your Professional CV PDF is ready and has been downloaded.",
    time: "2 hours ago",
    read: false,
  },
  {
    id: "notification-3",
    title: "Subscription active",
    message: "Your 6-month package is active and ready to use.",
    time: "Yesterday",
    read: true,
  },
];

/* =========================================
   DASHBOARD LAYOUT
========================================= */

function DashboardLogin({ theme }) {
  const pathname = usePathname();
  const dialog = useRef(null);

  useEffect(() => {
    const popup = dialog.current;
    popup.showModal();
    return () => popup.close();
  }, []);

  return (
    <div className="q-dashboard" data-theme={theme}>
      <dialog
        ref={dialog}
        aria-labelledby="dashboard-login-title"
        onCancel={event => event.preventDefault()}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-[var(--qd-radius-lg)] border border-[var(--qd-border)] bg-[var(--qd-surface)] p-7 text-center text-[var(--qd-text-primary)] shadow-[var(--qd-shadow-popover)] backdrop:bg-[var(--qd-overlay)]"
      >
        <p data-qd-title="" id="dashboard-login-title" className="text-xl font-semibold">
          You are not logged in
        </p>
        <Link
          data-qd-action="primary"
          href={{ pathname: "/login", query: { callbackUrl: pathname } }}
          className="qd-btn qd-btn-primary mt-6 w-full"
        >
          Login
        </Link>
      </dialog>
    </div>
  );
}

export default function CustomerDashboardLayout({ children }) {
  const router = useRouter();
  const { status, data: session } = useSession();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
    useState(false);

  const [theme, setTheme] = useState("light");

  const [themeReady, setThemeReady] = useState(false);

  const themeTransitionRef = useRef(false);

  /* =========================================
     LOAD SAVED THEME
     DEFAULT ALWAYS LIGHT
  ========================================= */

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(
        THEME_STORAGE_KEY
      );

      const initialTheme =
        savedTheme === "dark" ? "dark" : "light";

      setTheme(initialTheme);
    } catch (error) {
      console.error("Dashboard theme error:", error);

      setTheme("light");
    } finally {
      setThemeReady(true);
    }
  }, []);

  /* =========================================
     SAVE THEME
  ========================================= */

  useEffect(() => {
    if (!themeReady) return;

    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        theme
      );
    } catch (error) {
      console.error(
        "Dashboard theme save error:",
        error
      );
    }
  }, [theme, themeReady]);

  /* =========================================
     CIRCULAR INK THEME TRANSITION
  ========================================= */

  const toggleTheme = useCallback(
    async (event) => {
      if (
        !themeReady ||
        themeTransitionRef.current
      ) {
        return;
      }

      const root = document.documentElement;

      const nextTheme =
        theme === "dark" ? "light" : "dark";

      /* =====================================
         BUTTON POSITION
      ===================================== */

      const button = event.currentTarget;

      const rect = button.getBoundingClientRect();

      const x = rect.left + rect.width / 2;

      const y = rect.top + rect.height / 2;

      /* =====================================
         FULL SCREEN RADIUS
      ===================================== */

      const radius =
        Math.ceil(
          Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
          )
        ) + 2;

      /* =====================================
         APPLY DASHBOARD THEME
      ===================================== */

      const applyTheme = () => {
        flushSync(() => {
          setTheme(nextTheme);
        });
      };

      /* =====================================
         BROWSER SUPPORT & ACCESSIBILITY
      ===================================== */

      const prefersReducedMotion =
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

      if (
        typeof document.startViewTransition !==
          "function" ||
        prefersReducedMotion
      ) {
        applyTheme();
        return;
      }

      /* =====================================
         START INK ANIMATION
      ===================================== */

      themeTransitionRef.current = true;

      try {
        root.style.setProperty(
          "--theme-x",
          `${x}px`
        );

        root.style.setProperty(
          "--theme-y",
          `${y}px`
        );

        root.style.setProperty(
          "--theme-radius",
          `${radius}px`
        );

        root.classList.add(
          "theme-transitioning"
        );

        const transition =
          document.startViewTransition(() => {
            applyTheme();
          });

        transition.ready.catch(() => {});

        await transition.finished;
      } catch (error) {
        console.error(
          "Dashboard theme transition error:",
          error
        );

        applyTheme();
      } finally {
        root.classList.remove(
          "theme-transitioning"
        );

        root.style.removeProperty("--theme-x");

        root.style.removeProperty("--theme-y");

        root.style.removeProperty("--theme-radius");

        themeTransitionRef.current = false;
      }
    },
    [theme, themeReady]
  );

  /* =========================================
     MOBILE SIDEBAR
  ========================================= */

  const openMobileSidebar = useCallback(() => {
    setIsMobileSidebarOpen(true);
  }, []);

  const closeMobileSidebar = useCallback(() => {
    setIsMobileSidebarOpen(false);
  }, []);

  /* =========================================
     LOGOUT
  ========================================= */

  const handleLogout = async () => {
    try {
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error(
        "Dashboard logout error:",
        error
      );
    }
  };

  /* =========================================
     RENDER
  ========================================= */

  if (status === "loading") return null;
  if (status !== "authenticated" || !session?.user) {
    return <DashboardLogin theme={theme} />;
  }

  return (
    <div
      className="
        q-dashboard
        relative
        h-dvh
        w-full
        overflow-hidden
        font-sans
        antialiased
        transition-colors
        duration-300
      "
      data-theme={theme}
      style={{
        colorScheme: theme,
        backgroundColor: "var(--qd-background)",
        color: "var(--qd-text-primary)",
      }}
    >
      {/* SIDEBAR */}

      <DashboardSidebar
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={closeMobileSidebar}
        user={demoUser}
        onLogout={handleLogout}
      />

      {/* MAIN AREA */}

      <div
        className="
          flex
          h-dvh
          min-w-0
          flex-col
          overflow-hidden
          lg:ml-[290px]
        "
        style={{
          backgroundColor:
            "var(--qd-background-soft)",
        }}
      >
        {/* HEADER */}

        <DashboardHeader
          onMobileMenuOpen={openMobileSidebar}
          user={demoUser}
          notifications={demoNotifications}
          onLogout={handleLogout}
          theme={theme}
          onThemeToggle={toggleTheme}
          themeReady={themeReady}
        />

        {/* PAGE CONTENT */}

        <main
          id="dashboard-main-content"
          className="
            dashboard-scrollbar
            min-h-0
            flex-1
            overflow-x-hidden
            overflow-y-auto
            overscroll-contain
          "
          style={{
            backgroundColor:
              "var(--qd-background-soft)",
          }}
        >
          <div
            className="
              mx-auto
              w-full
              max-w-[1600px]
              px-4
              py-5
              sm:px-6
              sm:py-7
              lg:px-8
              lg:py-8
            "
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
