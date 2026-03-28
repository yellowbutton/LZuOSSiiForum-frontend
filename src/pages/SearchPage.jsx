import { useState } from "react";
import { Segmented } from "antd";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import PostPreviewCard from "../components/PostPreviewCard";
import { EmptyState, NeoButton, NeoCard, NeoInput, StatusPill } from "../components/Neo";
import { usePersistentState } from "../state/usePersistentState";
import { usePartitions } from "../state/PartitionContext";

const scopeOptions = [
  { value: "article", label: "文章" },
  { value: "comment", label: "评论" },
];

const sortOptions = [
  { value: "latest_interaction", label: "最新互动" },
  { value: "latest_published", label: "最新发布" },
  { value: "most_liked", label: "最多点赞" },
  { value: "most_viewed", label: "最多浏览" },
  { value: "hot", label: "综合热度" },
];

export default function SearchPage() {
  const navigate = useNavigate();
  const { categories, allSelected, selectedCategoryIds } = usePartitions();
  const [q, setQ] = usePersistentState("ui:search:q", "");
  const [scope, setScope] = usePersistentState("ui:search:scope", "article");
  const [sort, setSort] = usePersistentState("ui:search:sort", "latest_interaction");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const onSearch = async (e) => {
    e.preventDefault();
    if (!q.trim()) {
      return;
    }
    setError("");
    try {
      const baseParams = {
        q: q.trim(),
        scope,
        sort,
        post_page: 1,
        comment_page: 1,
      };

      if (allSelected) {
        const data = await api.search(baseParams);
        setResult(data);
        return;
      }

      if (selectedCategoryIds.length === 1) {
        const data = await api.search({ ...baseParams, category: selectedCategoryIds[0] });
        setResult(data);
        return;
      }

      const responses = await Promise.all(
        selectedCategoryIds.map((categoryId) => api.search({ ...baseParams, category: categoryId }))
      );

      const postMap = new Map();
      const commentMap = new Map();
      responses.forEach((data) => {
        (data.posts?.results || []).forEach((post) => postMap.set(post.id, post));
        (data.comments?.results || []).forEach((comment) => commentMap.set(comment.id, comment));
      });

      setResult({
        query: q.trim(),
        scope,
        sort,
        posts: { count: postMap.size, results: [...postMap.values()] },
        comments: { count: commentMap.size, results: [...commentMap.values()] },
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const selectedNames = categories
    .filter((item) => selectedCategoryIds.includes(item.id))
    .map((item) => item.name)
    .join(" / ");

  const activeScope = result?.scope || scope;

  return (
    <div className="stack">
      <NeoCard
        title="统一搜索"
        right={
          <StatusPill kind={allSelected ? "neutral" : "ok"}>
            {allSelected ? "全部分区" : `分区: ${selectedNames || "未匹配"}`}
          </StatusPill>
        }
      >
        <form className="stack" onSubmit={onSearch}>
          <div className="submit-inline">
            <NeoInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="输入关键词" />
            <NeoButton type="submit">搜索</NeoButton>
          </div>
          <div className="toolbar search-toolbar">
            <div className="segmented-wrap search-scope-wrap">
              <span className="segmented-label">范围</span>
              <Segmented
                className="neo-segmented"
                options={scopeOptions}
                value={scope}
                onChange={(value) => setScope(String(value))}
              />
            </div>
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
        </form>
        {error && <p className="text-error">{error}</p>}
      </NeoCard>

      {result && (
        <>
          {activeScope === "article" && (
            <NeoCard title="文章结果" right={<StatusPill>{result.posts?.count || 0} 条</StatusPill>}>
              {result.posts?.results?.length ? (
                <div className="stack">
                  {result.posts.results.map((post) => (
                    <PostPreviewCard
                      key={post.id}
                      post={post}
                      onOpenPost={() => navigate(`/posts/${post.id}`)}
                      onOpenAuthor={() => navigate(`/users/${post.author?.id}`)}
                      onAgreeUpdated={(agreeCount) => {
                        setResult((prev) => {
                          if (!prev?.posts?.results) {
                            return prev;
                          }
                          return {
                            ...prev,
                            posts: {
                              ...prev.posts,
                              results: prev.posts.results.map((item) =>
                                item.id === post.id ? { ...item, agree_count: agreeCount } : item
                              ),
                            },
                          };
                        });
                      }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState text="暂无文章命中" />
              )}
            </NeoCard>
          )}

          {activeScope === "comment" && (
            <NeoCard title="评论结果" right={<StatusPill>{result.comments?.count || 0} 条</StatusPill>}>
              {result.comments?.results?.length ? (
                <div className="stack">
                  {result.comments.results.map((comment) => (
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
              ) : (
                <EmptyState text="暂无评论命中" />
              )}
            </NeoCard>
          )}
        </>
      )}
    </div>
  );
}
