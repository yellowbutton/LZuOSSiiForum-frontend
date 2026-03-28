import { useEffect, useMemo, useState } from "react";
import { Segmented } from "antd";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import PostPreviewCard from "../components/PostPreviewCard";
import { EmptyState, NeoCard, StatusPill } from "../components/Neo";
import { usePartitions } from "../state/PartitionContext";

const sortOptions = [
  { value: "latest_published", label: "最新发布" },
  { value: "latest_interaction", label: "最新互动" },
  { value: "most_liked", label: "最多点赞" },
  { value: "most_viewed", label: "最多浏览" },
  { value: "hot", label: "综合热度" },
];

export default function UserPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const userId = Number(id);
  const { categories, allSelected, selectedCategoryIds } = usePartitions();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postCount, setPostCount] = useState(0);
  const [comments, setComments] = useState([]);
  const [commentCount, setCommentCount] = useState(0);
  const [sort, setSort] = useState("latest_published");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");

    const load = async () => {
      try {
        const buildPostQuery = (categoryId) =>
          `?author=${userId}&page=1&page_size=20&sort=${sort}${categoryId ? `&category=${categoryId}` : ""}`;

        const buildCommentParams = (categoryId) => ({
          author: userId,
          page: 1,
          page_size: 20,
          sort: "latest_interaction",
          ...(categoryId ? { category: categoryId } : {}),
        });

        let postList = [];
        let commentList = [];
        let postTotal = 0;
        let commentTotal = 0;

        if (allSelected || selectedCategoryIds.length <= 1) {
          const singleCategory = selectedCategoryIds.length === 1 ? selectedCategoryIds[0] : null;
          const [postRes, commentRes] = await Promise.all([
            api.posts(buildPostQuery(singleCategory)),
            api.comments(buildCommentParams(singleCategory)),
          ]);
          postList = Array.isArray(postRes.results) ? postRes.results : [];
          commentList = Array.isArray(commentRes.results) ? commentRes.results : [];
          postTotal = postRes.count || 0;
          commentTotal = commentRes.count || 0;
        } else {
          const [postResponses, commentResponses] = await Promise.all([
            Promise.all(selectedCategoryIds.map((categoryId) => api.posts(buildPostQuery(categoryId)))),
            Promise.all(selectedCategoryIds.map((categoryId) => api.comments(buildCommentParams(categoryId)))),
          ]);

          const postMap = new Map();
          const commentMap = new Map();

          postResponses.forEach((res) => {
            (res.results || []).forEach((item) => postMap.set(item.id, item));
          });
          commentResponses.forEach((res) => {
            (res.results || []).forEach((item) => commentMap.set(item.id, item));
          });

          postList = [...postMap.values()];
          commentList = [...commentMap.values()];
          postTotal = postList.length;
          commentTotal = commentList.length;
        }

        const fallbackUser = postList[0]?.author || commentList[0]?.author || null;

        try {
          const profileRes = await api.userDetail(userId);
          setProfile(profileRes);
        } catch {
          setProfile(
            fallbackUser
              ? { id: fallbackUser.id, username: fallbackUser.username }
              : { id: userId, username: `用户 ${userId}` }
          );
        }

        setPosts(postList);
        setComments(commentList);
        setPostCount(postTotal);
        setCommentCount(commentTotal);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [userId, sort, allSelected, selectedCategoryIds.join(",")]);

  const displayPosts = posts;
  const displayComments = comments;

  // 选项卡切换：文章/评论
  const [tab, setTab] = useState("文章");

  const selectedPartitionText = useMemo(() => {
    if (allSelected) {
      return "全部分区";
    }
    const names = categories
      .filter((item) => selectedCategoryIds.includes(item.id))
      .map((item) => item.name);
    return names.length ? names.join(" / ") : "未匹配";
  }, [allSelected, categories, selectedCategoryIds]);

  return (
    <div className="stack">
      {error && <p className="text-error">{error}</p>}

      <NeoCard
        title={profile ? `@${profile.username} 的主页` : "用户主页"}
        right={<StatusPill kind={allSelected ? "neutral" : "ok"}>分区: {selectedPartitionText}</StatusPill>}
      >
        {loading && <p>加载中...</p>}
        {!loading && profile && (
          <div className="meta-line">
            <span>用户 ID {profile.id}</span>
            <span>公开文章 {postCount}</span>
            <span>评论 {commentCount}</span>
          </div>
        )}
      </NeoCard>

      {/* 文章/评论选项卡 */}
      <div className="segmented-wrap" style={{ margin: "0 0 0 0" }}>
        <Segmented
          className="neo-segmented"
          options={["文章", "评论"]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === "文章" && (
        <NeoCard
          title="Ta 的文章"
          right={
            <div className="segmented-wrap segmented-wrap-compact">
              <span className="segmented-label">排序</span>
              <Segmented
                className="neo-segmented"
                options={sortOptions}
                value={sort}
                onChange={(value) => setSort(String(value))}
              />
            </div>
          }
        >
          {!loading && displayPosts.length === 0 && <EmptyState text="这个用户在当前分区没有文章" />}
          <div className="stack">
            {displayPosts.map((post) => (
              <PostPreviewCard
                key={post.id}
                post={post}
                onOpenPost={() => navigate(`/posts/${post.id}`)}
                onOpenAuthor={() => navigate(`/users/${post.author?.id}`)}
                onAgreeUpdated={(agreeCount) => {
                  setPosts((prev) => prev.map((item) => (item.id === post.id ? { ...item, agree_count: agreeCount } : item)));
                }}
              />
            ))}
          </div>
        </NeoCard>
      )}

      {tab === "评论" && (
        <NeoCard title="Ta 的最新评论">
          {!loading && displayComments.length === 0 && <EmptyState text="这个用户在当前分区没有评论" />}
          <div className="stack">
            {displayComments.map((comment) => (
              <NeoCard key={comment.id} onClick={() => navigate(`/posts/${comment.post}`)} title={`评论 #${comment.id}`}>
                <p>{comment.content}</p>
                <div className="meta-line">
                  <span>所属文章 #{comment.post}</span>
                  <span>点赞 {comment.like_count}</span>
                  <span>回复 {comment.reply_count}</span>
                </div>
              </NeoCard>
            ))}
          </div>
        </NeoCard>
      )}
    </div>
  );
}
