export function getPostStatusText(status) {
  const map = {
    published: "已发布",
    draft: "草稿",
    cantpub: "不可发布",
  };
  return map[status] || "未知状态";
}

export function getPostStatusKind(status) {
  if (status === "published") {
    return "ok";
  }
  if (status === "draft") {
    return "neutral";
  }
  return "warn";
}

export function getCommentReviewText(comment) {
  const map = {
    pending: "待审核",
    published: "已发布",
    rejected: "已驳回",
  };
  return map[comment?.status] || "状态未知";
}

export function getCommentReviewKind(comment) {
  if (comment?.status === "published") {
    return "ok";
  }
  if (comment?.status === "pending") {
    return "warn";
  }
  if (comment?.status === "rejected") {
    return "error";
  }
  return "neutral";
}
