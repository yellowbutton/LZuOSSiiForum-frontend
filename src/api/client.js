const defaultHeaders = {
  "Content-Type": "application/json",
};

const csrfSafeMethods = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);

function getCookie(name) {
  const cookieParts = document.cookie ? document.cookie.split(";") : [];
  for (const part of cookieParts) {
    const cookie = part.trim();
    if (cookie.startsWith(`${name}=`)) {
      return decodeURIComponent(cookie.slice(name.length + 1));
    }
  }
  return "";
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = {
    ...defaultHeaders,
    ...(options.headers || {}),
  };

  if (!csrfSafeMethods.has(method)) {
    const csrfToken = getCookie("csrftoken");
    if (csrfToken) {
      headers["X-CSRFToken"] = csrfToken;
    }
  }

  const config = {
    method,
    credentials: "include",
    headers,
  };

  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(path, config);
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      data?.detail ||
      (typeof data === "object" && data
        ? Object.entries(data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(",") : String(v)}`)
            .join(" | ")
        : "请求失败");
    const error = new Error(message);
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

export const api = {
  register: (payload) => apiRequest("/api/user", { method: "POST", body: payload }),
  userDetail: (id) => apiRequest(`/api/user/${id}`),
  updateUser: (id, payload) => apiRequest(`/api/user/${id}`, { method: "PATCH", body: payload }),
  login: (payload) => apiRequest("/api/login", { method: "POST", body: payload }),
  checkLogin: () => apiRequest("/api/login"),
  logout: () => apiRequest("/api/login", { method: "DELETE" }),

  posts: (query = "") => apiRequest(`/api/blog/posts${query}`),
  postDetail: (id) => apiRequest(`/api/blog/posts/${id}`),
  createPost: (payload) => apiRequest("/api/blog/posts", { method: "POST", body: payload }),
  updatePost: (id, payload) => apiRequest(`/api/blog/posts/${id}`, { method: "PATCH", body: payload }),
  agreePost: (id) => apiRequest(`/api/blog/posts/${id}/agree`, { method: "POST" }),
  cancelAgreePost: (id) => apiRequest(`/api/blog/posts/${id}/agree`, { method: "DELETE" }),

  categories: () => apiRequest("/api/blog/categories"),
  tags: () => apiRequest("/api/blog/tags"),
  createTag: (payload) => apiRequest("/api/blog/tags", { method: "POST", body: payload }),

  commentsTree: (params) => apiRequest(`/api/blog/comments/tree?${new URLSearchParams(params).toString()}`),
  comments: (params) => apiRequest(`/api/blog/comments?${new URLSearchParams(params).toString()}`),
  commentDetail: (id) => apiRequest(`/api/blog/comments/${id}`),
  createComment: (payload) => apiRequest("/api/blog/comments", { method: "POST", body: payload }),
  likeComment: (id) => apiRequest(`/api/blog/comments/${id}/like`, { method: "POST" }),
  cancelLikeComment: (id) => apiRequest(`/api/blog/comments/${id}/like`, { method: "DELETE" }),

  search: (params) => {
    const query =
      params instanceof URLSearchParams
        ? params.toString()
        : typeof params === "string"
          ? params
          : new URLSearchParams(params).toString();
    return apiRequest(`/api/blog/search?${query}`);
  },

  notifications: (query = "") => apiRequest(`/api/notifications${query}`),
  unreadCount: () => apiRequest("/api/notifications/unread-count"),
  readNotification: (id) => apiRequest(`/api/notifications/${id}/read`, { method: "POST" }),
  readAllNotifications: () => apiRequest("/api/notifications/read-all", { method: "POST" }),
};
