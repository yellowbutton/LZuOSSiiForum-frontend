import { Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api/client";
import { NeoPartitionHeader, NeoShell, NeoTopBar } from "./components/Neo";
import HomePage from "./pages/HomePage";
import PostPage from "./pages/PostPage";
import SearchPage from "./pages/SearchPage";
import LoginPage from "./pages/LoginPage";
import NotificationsPage from "./pages/NotificationsPage";
import UserPage from "./pages/UserPage";
import ComposePage from "./pages/ComposePage";
import { useAuth } from "./state/AuthContext";
import { usePartitions } from "./state/PartitionContext";

export default function App() {
  const { user, loading, setUser } = useAuth();
  const { categories, selectedCategoryIds, allSelected, toggleCategory, selectAll } = usePartitions();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api
      .unreadCount()
      .then((res) => setUnreadCount(res.unread_count || 0))
      .catch(() => setUnreadCount(0));
  };

  useEffect(() => {
    refreshUnread();
  }, [user]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const timer = window.setInterval(() => {
      refreshUnread();
    }, 15000);

    return () => {
      window.clearInterval(timer);
    };
  }, [user]);

  if (loading) {
    return <div className="screen-center">加载登录状态...</div>;
  }

  return (
    <NeoShell>
      <NeoPartitionHeader
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        allSelected={allSelected}
        onToggleCategory={toggleCategory}
        onSelectAll={selectAll}
      />
      <main className="main-grid content-wrap">
        <NeoTopBar
          user={user}
          unreadCount={unreadCount}
          onLogout={
            user
              ? async () => {
                  await api.logout();
                  setUser(null);
                }
              : null
          }
        />
        <section className="content-panel">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/posts/:id" element={<PostPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/compose" element={<ComposePage canUse={Boolean(user)} />} />
            <Route path="/users/:id" element={<UserPage />} />
            <Route path="/auth" element={<LoginPage />} />
            <Route
              path="/notifications"
              element={<NotificationsPage canUse={Boolean(user)} onUnreadRefresh={refreshUnread} />}
            />
          </Routes>
        </section>
      </main>
    </NeoShell>
  );
}
