import { Link, NavLink } from "react-router-dom";

export function NeoShell({ children }) {
  return <div className="neo-shell">{children}</div>;
}

export function NeoCard({ title, right, children, onClick, className = "" }) {
  const clickable = typeof onClick === "function";

  return (
    <section
      className={`neo-card ${clickable ? "neo-card-clickable" : ""} ${className}`.trim()}
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {(title || right) && (
        <header className="neo-card-header">
          <h3>{title}</h3>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function NeoButton({ children, variant = "default", className = "", ...props }) {
  return (
    <button className={`neo-button neo-${variant} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}

export function NeoInput(props) {
  return <input className="neo-input" {...props} />;
}

export function NeoTextarea(props) {
  return <textarea className="neo-textarea" {...props} />;
}

export function StatusPill({ kind = "neutral", children }) {
  return <span className={`status-pill status-${kind}`}>{children}</span>;
}

export function NeoPartitionHeader({
  categories,
  selectedCategoryIds,
  allSelected,
  onToggleCategory,
  onSelectAll,
}) {
  return (
    <header className="neo-header" aria-label="分区筛选">
      <div className="partition-center">
        <NeoButton
          type="button"
          variant={allSelected ? "accent" : "ghost"}
          onClick={onSelectAll}
          aria-pressed={allSelected}
        >
          全部分区
        </NeoButton>
        {(categories || []).map((category) => {
          const active = selectedCategoryIds.includes(category.id);
          return (
            <NeoButton
              key={category.id}
              type="button"
              variant={active ? "accent" : "ghost"}
              onClick={() => onToggleCategory(category.id)}
              aria-pressed={active}
            >
              {category.name}
            </NeoButton>
          );
        })}
      </div>
    </header>
  );
}

export function NeoTopBar({ user, unreadCount, onLogout }) {
  return (
    <aside className="neo-topbar">
      <Link className="brand" to="/">
        LZuOSS ii
      </Link>
      <nav className="neo-nav">
        <NavLink to="/">首页</NavLink>
        <NavLink to="/search">搜索</NavLink>
        <NavLink to="/compose">写文章</NavLink>
        <NavLink to="/notifications">通知{unreadCount > 0 ? `(${unreadCount})` : ""}</NavLink>
        {!user ? <NavLink to="/auth">登录</NavLink> : null}
      </nav>
      <div className="neo-user-wrap">
        <div className="neo-user">{user ? `@${user.username}` : "未登录"}</div>
        {user && onLogout ? (
          <NeoButton variant="ghost" onClick={onLogout}>
            退出
          </NeoButton>
        ) : null}
      </div>
    </aside>
  );
}

export function NeoHeader({
  user,
  unreadCount,
  onLogout,
  categories,
  selectedCategoryIds,
  allSelected,
  onToggleCategory,
  onSelectAll,
}) {
  return (
    <NeoTopBar user={user} unreadCount={unreadCount} onLogout={onLogout} />
  );
}

export function EmptyState({ text }) {
  return <div className="empty-state">{text}</div>;
}
