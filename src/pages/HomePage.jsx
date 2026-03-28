import { useEffect, useState } from "react";
import { Segmented } from "antd";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import PostPreviewCard from "../components/PostPreviewCard";
import { EmptyState, NeoButton, NeoCard, StatusPill } from "../components/Neo";
import { usePartitions } from "../state/PartitionContext";
import { usePersistentState } from "../state/usePersistentState";

const sortOptions = [
  { value: "latest_published", label: "最新发布" },
  { value: "latest_interaction", label: "最新互动" },
  { value: "most_liked", label: "最多点赞" },
  { value: "most_viewed", label: "最多浏览" },
  { value: "hot", label: "综合热度" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { categories, allSelected, selectedCategoryIds, filterByPartition } = usePartitions();
  const [list, setList] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = usePersistentState("ui:home:sort", "latest_published");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pageSize = 10;

  const sortMergedPosts = (items) => {
    const ranked = [...items];
    ranked.sort((a, b) => {
      if (sort === "most_liked") {
        return Number(b.agree_count || 0) - Number(a.agree_count || 0);
      }
      if (sort === "most_viewed") {
        return Number(b.view_count || 0) - Number(a.view_count || 0);
      }
      if (sort === "hot") {
        return Number(b.hot_score || 0) - Number(a.hot_score || 0);
      }
      const left = new Date(
        (sort === "latest_interaction" ? a.last_interacted_at : a.published_at) || a.updated_at || 0
      ).getTime();
      const right = new Date(
        (sort === "latest_interaction" ? b.last_interacted_at : b.published_at) || b.updated_at || 0
      ).getTime();
      return right - left;
    });
    return ranked;
  };

  const maxPage = Math.max(1, Math.ceil(count / pageSize));

  useEffect(() => {
    setPage(1);
  }, [sort, selectedCategoryIds.join(",")]);

  useEffect(() => {
    setLoading(true);
    setError("");
    const load = async () => {
      try {
        if (allSelected || selectedCategoryIds.length <= 1) {
          const categoryQuery = selectedCategoryIds[0] ? `&category=${selectedCategoryIds[0]}` : "";
          const res = await api.posts(`?page=${page}&page_size=${pageSize}&sort=${sort}${categoryQuery}`);
          setList(res.results || []);
          setCount(res.count || 0);
          return;
        }

        const responses = await Promise.all(
          selectedCategoryIds.map((categoryId) => api.posts(`?page=1&page_size=50&sort=${sort}&category=${categoryId}`))
        );
        const mergedMap = new Map();
        responses.forEach((res) => {
          (res.results || []).forEach((post) => {
            mergedMap.set(post.id, post);
          });
        });
        const merged = sortMergedPosts([...mergedMap.values()]);
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        setList(merged.slice(start, end));
        setCount(merged.length);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [page, sort, allSelected, selectedCategoryIds.join(",")]);

  const displayList = filterByPartition(list);
  const selectedNames = categories
    .filter((item) => selectedCategoryIds.includes(item.id))
    .map((item) => item.name)
    .join(" / ");


  return (
    <div className="stack">
      <NeoCard
        title="文章流"
        right={
          <StatusPill kind={allSelected ? "neutral" : "ok"}>
            {allSelected ? "全部分区" : `分区: ${selectedNames || "未匹配"}`} | {count} 篇
          </StatusPill>
        }
      >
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

        {loading && <p>加载中...</p>}
        {error && <p className="text-error">{error}</p>}
        {!loading && displayList.length === 0 && <EmptyState text="当前分区暂无文章" />}

        <div className="post-grid">
          {displayList.map((post) => (
            <PostPreviewCard
              key={post.id}
              post={post}
              onOpenPost={() => navigate(`/posts/${post.id}`)}
              onOpenAuthor={() => navigate(`/users/${post.author?.id}`)}
              onAgreeUpdated={(agreeCount) => {
                setList((prev) => prev.map((item) => (item.id === post.id ? { ...item, agree_count: agreeCount } : item)));
              }}
            />
          ))}
        </div>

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
    </div>
  );
}
