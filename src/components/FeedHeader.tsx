import { useNavigate } from "@/lib/router-compat";
import { Bell } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";

const FeedHeader = () => {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md" role="banner">
      <div className="relative mx-auto flex max-w-lg items-center justify-center px-4 py-3">
        {/* Center: Logo Text */}
        <h1 className="font-display text-2xl font-black uppercase tracking-wide">
          <span style={{ color: 'hsl(25, 90%, 55%)' }}>Pet</span><span style={{ color: 'hsl(85, 45%, 38%)' }}>Keep</span>
        </h1>

        {/* Right: Bell with badge */}
        <button
          onClick={() => navigate("/notifications")}
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className="absolute right-4 rounded-full p-2 text-foreground transition-colors hover:bg-secondary"
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

export default FeedHeader;
