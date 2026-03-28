import { useEffect, useMemo, useState } from "react";
import { Segmented } from "antd";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import CommentTree from "../components/CommentTree";
import { NeoButton, NeoCard, NeoTextarea, StatusPill } from "../components/Neo";
import { useAuth } from "../state/AuthContext";
import { usePartitions } from "../state/PartitionContext";
import { usePersistentState } from "../state/usePersistentState";
import { getPostStatusKind, getPostStatusText } from "../utils/statusText";

const sortOptions = [
  { value: "latest_interaction", label: "最新互动" },
  { value: "latest_published", label: "最新发布" },
  { value: "most_liked", label: "最多点赞" },
  { value: "hot", label: "综合热度" },
];

export default function PostPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories } = usePartitions();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [page, setPage] = useState(1);
  const [sort, setSort] = usePersistentState("ui:post:commentSort", "latest_interaction");
  const [count, setCount] = useState(0);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  const maxPage = useMemo(() => Math.max(1, Math.ceil(count / 10)), [count]);

  const load = async () => {
    try {
      const postRes = await api.postDetail(id);
      setPost(postRes);

      const commentsRes = await api.commentsTree({ post: id, page, page_size: 10, sort });
      setComments(commentsRes.results || []);
      setCount(commentsRes.count || 0);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [id, page, sort]);

  useEffect(() => {
    if (location.hash !== "#comments-section") {
      return;
    }
    const timer = window.setTimeout(() => {
      document.getElementById("comments-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.hash, post, comments.length]);

  const submitComment = async (payload) => {
    try {
      await api.createComment(payload);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onLikeComment = async (commentId) => {
    try {
      await api.likeComment(commentId);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const canEditPost = Boolean(user?.id && post?.author?.id) && user.id === post.author.id;

  return (
    <div className="stack">
      {error && <p className="text-error">{error}</p>}
      {post && (
        <NeoCard
          title={post.title}
          right={
            <StatusPill kind={getPostStatusKind(post.status)}>
              {getPostStatusText(post.status)}
            </StatusPill>
          }
        >
          <div className="markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content || ""}</ReactMarkdown>
          </div>
          <div className="meta-line">
            <span>
              作者 <Link className="neo-link-inline" to={`/users/${post.author?.id}`}>{post.author?.username}</Link>
            </span>
            <span>
              分区
              {categories.find((item) => item.id === post.category)?.name || post.category_name || "未分类"}
            </span>
            <span>浏览 {post.view_count}</span>
            <span>赞同 {post.agree_count}</span>
            <span>热度 {Number(post.hot_score || 0).toFixed(1)}</span>
          </div>
          {canEditPost && (
            <div className="row-actions">
              <NeoButton type="button" variant="ghost" onClick={() => navigate(`/compose?edit=${post.id}`)}>
                编辑文章
              </NeoButton>
            </div>
          )}
        </NeoCard>
      )}

      {post && <NeoCard title="发布评论">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!content.trim()) {
              return;
            }
            submitComment({ post: Number(id), content: content.trim() });
            setContent("");
          }}
        >
          <div className="submit-inline submit-inline-textarea">
            <NeoTextarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="写点什么..." rows={4} />
            <NeoButton type="submit">发送评论</NeoButton>
          </div>
        </form>
      </NeoCard>}

      {post && <div id="comments-section">
        <NeoCard title="评论区">
          <div className="toolbar">
            <div className="segmented-wrap">
              <span className="segmented-label">排序</span>
              <Segmented
                className="neo-segmented"
                options={sortOptions}
                value={sort}
                onChange={(value) => setSort(String(value))}
              />
            </div>
          </div>

          <CommentTree
            comments={comments}
            onLike={onLikeComment}
            onReply={(node, reply) => submitComment({ post: Number(id), parent: node.id, content: reply })}
          />

          <div className="pager">
            <NeoButton disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              上一页
            </NeoButton>
            <span>
              {page} / {maxPage}
            </span>
            <NeoButton disabled={page >= maxPage} onClick={() => setPage((p) => p + 1)}>
              下一页
            </NeoButton>
          </div>
        </NeoCard>
      </div>}
    </div>
  );
}
