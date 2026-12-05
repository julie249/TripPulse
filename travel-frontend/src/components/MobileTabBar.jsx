import React from "react";
import { NavLink } from "react-router-dom";
import { Home, Compass, PlusCircle, Heart, MessageSquare } from "lucide-react";
import { useI18n } from "../context/I18nContext";

export default function MobileTabBar() {
  const { t } = useI18n();

  const items = [
    { to: "/", icon: Home, label: t("nav.home", "Home") },
    { to: "/explore", icon: Compass, label: t("nav.explore", "Explore") },
    { to: "/plan", icon: PlusCircle, label: t("nav.plan", "Plan") },
    { to: "/saved", icon: Heart, label: t("nav.saved", "Saved") },
    { to: "/chat", icon: MessageSquare, label: t("nav.chat", "Chat") },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-[50] border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl no-print"
    >
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "text-[var(--color-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
