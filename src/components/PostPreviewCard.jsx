import { useEffect, useState } from "react";
import { api } from "../api/client";
import CommentTree from "./CommentTree";
import { EmptyState, NeoButton, NeoCard, StatusPill } from "./Neo";
import { getPostStatusKind, getPostStatusText } from "../utils/statusText";

export default function PostPreviewCard({ post, onOpenPost, onOpenAuthor, onAgreeUpdated }) {
  const [expanded, setExpanded] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentCount, setCommentCount] = useState(null);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [agreeCount, setAgreeCount] = useState(post.agree_count ?? 0);

  useEffect(() => {
    setAgreeCount(post.agree_count ?? 0);
  }, [post.agree_count, post.id]);

  const countCommentNodes = (nodes) => {
    if (!Array.isArray(nodes)) {
      return 0;
    }
    return nodes.reduce((acc, node) => acc + 1 + countCommentNodes(node.replies), 0);
  };

  const fetchTotalComments = async () => {
    let page = 1;
    const pageSize = 50;
    let totalNodes = 0;
    let fetchedTopLevel = 0;

    while (true) {
      const res = await api.commentsTree({ post: post.id, page, page_size: pageSize, sort: "latest_interaction" });
      const nodes = res.results || [];
      const topLevelCount = Number(res.count || 0);
      totalNodes += countCommentNodes(nodes);
      fetchedTopLevel += nodes.length;

      if (nodes.length === 0 || fetchedTopLevel >= topLevelCount) {
        break;
      }
      page += 1;
    }

    setCommentCount(totalNodes);
  };

  const loadPreviewTree = async () => {
    const res = await api.commentsTree({ post: post.id, page: 1, page_size: 10, sort: "latest_interaction" });
    const tree = res.results || [];
    setComments(tree);
    setCommentCount((prev) => Math.max(prev ?? 0, countCommentNodes(tree)));
  };

  useEffect(() => {
    let mounted = true;
    fetchTotalComments().catch(() => {
      if (mounted) {
        setCommentCount(0);
      }
    });
    return () => {
      mounted = false;
    };
  }, [post.id]);

  const togglePreviewComments = async () => {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    if (comments.length > 0) {
      return;
    }

    setLoadingComments(true);
    setCommentError("");
    try {
      await loadPreviewTree();
    } catch (err) {
      setCommentError(err.message);
      setComments([]);
      setCommentCount((prev) => prev ?? 0);
    } finally {
      setLoadingComments(false);
    }
  };

  const onPreviewLike = async (commentId) => {
    try {
      await api.likeComment(commentId);
      await loadPreviewTree();
    } catch (err) {
      setCommentError(err.message);
    }
  };

  const onPreviewReply = async (node, reply) => {
    try {
      await api.createComment({ post: Number(post.id), parent: node.id, content: reply });
      await loadPreviewTree();
    } catch (err) {
      setCommentError(err.message);
    }
  };

  const onAgree = async () => {
    const result = await api.agreePost(post.id);
    const nextCount = result.agree_count ?? 0;
    setAgreeCount(nextCount);
    if (typeof onAgreeUpdated === "function") {
      onAgreeUpdated(nextCount);
    }
  };

  const resolvedCount = typeof commentCount === "number" ? commentCount : "...";

  return (
    <NeoCard key={post.id} onClick={onOpenPost}>
      <div className="post-headline-row">
        <NeoButton
          variant="ghost"
          onClick={(event) => {
            event.stopPropagation();
            onOpenAuthor();
          }}
        >
          @{post.author?.username || "匿名"}
        </NeoButton>
        <h3 className="post-title-inline">{post.title}</h3>
        <div className="post-title-cluster">
          <StatusPill kind={getPostStatusKind(post.status)}>{getPostStatusText(post.status)}</StatusPill>
        </div>
      </div>

      <p className="excerpt">{(post.content || "").slice(0, 140)}</p>
      <div className="meta-line">
        <span>分类 {post.category_name || "未分类"}</span>
        <span>浏览 {post.view_count}</span>
      </div>
      <div className="row-actions">
        <NeoButton
          variant="ghost"
          aria-pressed={expanded}
          onClick={(event) => {
            event.stopPropagation();
            togglePreviewComments();
          }}
        >
          {expanded ? `收起评论 (${resolvedCount})` : `展开评论 (${resolvedCount})`}
        </NeoButton>
        <NeoButton
          variant="accent"
          onClick={(event) => {
            event.stopPropagation();
            onAgree();
          }}
        >
          赞同 ({agreeCount})
        </NeoButton>
      </div>

      {expanded && (
        <div className="preview-comments" onClick={(event) => event.stopPropagation()}>
          {loadingComments && <p>评论加载中...</p>}
          {commentError && <p className="text-error">{commentError}</p>}
          {!loadingComments && !commentError && comments.length === 0 && <EmptyState text="暂无评论" />}
          {!loadingComments && !commentError && comments.length > 0 && (
            <CommentTree comments={comments} onLike={onPreviewLike} onReply={onPreviewReply} />
          )}
        </div>
      )}
    </NeoCard>
  );
}
