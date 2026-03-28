import { useEffect, useMemo, useState } from "react";
import { ConfigProvider, Segmented, Select } from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, NeoButton, NeoCard, NeoInput, NeoTextarea, StatusPill } from "../components/Neo";
import { usePersistentState } from "../state/usePersistentState";

const stepOptions = [
  { value: "edit", label: "1. 编辑内容" },
  { value: "publish", label: "2. 发布设置" },
];

export default function ComposePage({ canUse }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editPostIdRaw = Number(searchParams.get("edit"));
  const editPostId = Number.isInteger(editPostIdRaw) && editPostIdRaw > 0 ? editPostIdRaw : null;
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [step, setStep] = useState("edit");
  const [categoryId, setCategoryId] = usePersistentState("ui:compose:category", null);
  const [selectedTagIds, setSelectedTagIds] = usePersistentState("ui:compose:tagIds", []);
  const [currentPostId, setCurrentPostId] = useState(null);
  const [loadingPost, setLoadingPost] = useState(false);

  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [tagSearch, setTagSearch] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const normalizedTagIds = useMemo(
    () => [...new Set((Array.isArray(selectedTagIds) ? selectedTagIds : []).map((id) => Number(id)).filter((id) => Number.isInteger(id)))],
    [selectedTagIds]
  );

  useEffect(() => {
    // Backward cleanup: old versions persisted these fields; new behavior must start blank each time.
    window.localStorage.removeItem("ui:compose:title");
    window.localStorage.removeItem("ui:compose:content");
    window.localStorage.removeItem("ui:compose:step");
  }, []);

  useEffect(() => {
    if (!canUse) {
      return;
    }

    let cancelled = false;
    Promise.all([api.categories(), api.tags()])
      .then(([categoryRes, tagRes]) => {
        if (cancelled) {
          return;
        }
        const nextCategories = Array.isArray(categoryRes) ? categoryRes : [];
        const nextTags = Array.isArray(tagRes) ? tagRes : [];
        setCategories(nextCategories);
        setTags(nextTags);

        const categoryIds = new Set(nextCategories.map((item) => item.id));
        if (categoryId !== null && !categoryIds.has(Number(categoryId))) {
          setCategoryId(null);
        }

        const tagIds = new Set(nextTags.map((item) => item.id));
        setSelectedTagIds((prev) => {
          if (!Array.isArray(prev)) {
            return [];
          }
          return prev.map((id) => Number(id)).filter((id) => tagIds.has(id));
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [canUse]);

  useEffect(() => {
    if (!canUse) {
      return;
    }

    if (!editPostId) {
      setCurrentPostId(null);
      return;
    }

    let cancelled = false;
    setLoadingPost(true);
    setError("");
    api
      .postDetail(editPostId)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setCurrentPostId(data.id);
        setTitle(data.title || "");
        setContent(data.content || "");
        setCategoryId(typeof data.category === "number" ? data.category : null);
        setSelectedTagIds((data.tags_detail || []).map((item) => item.id));
        setStep("edit");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPost(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [canUse, editPostId]);

  const validateMainContent = () => {
    if (!title.trim()) {
      setError("标题不能为空");
      return false;
    }
    if (!content.trim()) {
      setError("内容不能为空");
      return false;
    }
    return true;
  };

  const saveDraft = async () => {
    setError("");
    setMessage("");
    if (!validateMainContent()) {
      return;
    }

    setSubmitting(true);
    try {
      if (currentPostId) {
        const updated = await api.updatePost(currentPostId, {
          title: title.trim(),
          content: content.trim(),
          status: "draft",
        });
        setCurrentPostId(updated.id || currentPostId);
        setMessage(`草稿已更新（#${updated.id || currentPostId}）`);
      } else {
        const draft = await api.createPost({
          title: title.trim(),
          content: content.trim(),
          status: "draft",
        });
        setCurrentPostId(draft.id);
        setMessage(`草稿已保存（#${draft.id}）`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const goStepTwo = () => {
    setError("");
    setMessage("");
    if (!validateMainContent()) {
      return;
    }
    setStep("publish");
  };

  const publishPost = async () => {
    setError("");
    setMessage("");
    if (!validateMainContent()) {
      return;
    }
    if (!categoryId) {
      setError("请选择发布分类");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        status: "published",
        category: Number(categoryId),
        tag_ids: normalizedTagIds,
      };
      const created = currentPostId ? await api.updatePost(currentPostId, payload) : await api.createPost(payload);

      setTitle("");
      setContent("");
      setCategoryId(null);
      setSelectedTagIds([]);
      setTagSearch("");
      setNewTagName("");
      setCurrentPostId(null);
      setStep("edit");
      navigate(`/posts/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const createTag = async () => {
    const raw = (newTagName || tagSearch).trim();
    if (!raw) {
      return;
    }

    setError("");
    const existed = tags.find((item) => item.name.toLowerCase() === raw.toLowerCase());
    if (existed) {
      setSelectedTagIds((prev) => [...new Set([...(Array.isArray(prev) ? prev : []), existed.id])]);
      setNewTagName("");
      setTagSearch("");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createTag({ name: raw });
      setTags((prev) => [...prev, created]);
      setSelectedTagIds((prev) => [...new Set([...(Array.isArray(prev) ? prev : []), created.id])]);
      setNewTagName("");
      setTagSearch("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!canUse) {
    return <NeoCard title="写文章">请先登录后再写文章。</NeoCard>;
  }

  return (
    <div className="stack">
      <NeoCard
        title={editPostId ? `编辑文章 #${editPostId}` : "写文章"}
        right={<StatusPill kind={step === "edit" ? "neutral" : "ok"}>{step === "edit" ? "草稿中" : "准备发布"}</StatusPill>}
      >
        <div className="segmented-wrap compose-step-wrap">
          <span className="segmented-label">流程</span>
          <Segmented
            className="neo-segmented compose-step-tabs"
            options={stepOptions}
            value={step}
            onChange={(value) => setStep(String(value))}
          />
        </div>
      </NeoCard>

      {error && <p className="text-error">{error}</p>}
      {message && <StatusPill kind="ok">{message}</StatusPill>}
      {loadingPost && <NeoCard title="加载编辑内容"><p>正在加载文章...</p></NeoCard>}

      {!loadingPost && step === "edit" && (
        <NeoCard title="">
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <NeoInput
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="输入文章标题"
              maxLength={120}
            />
            <NeoTextarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="输入正文（支持 Markdown）"
              rows={14}
            />
            <div className="row-actions">
              <NeoButton style={{ marginLeft: "auto" }} type="button" onClick={saveDraft} disabled={submitting}>
                保存为草稿
              </NeoButton>
            </div>
          </form>
        </NeoCard>
      )}

      {!loadingPost && step === "publish" && (
        <NeoCard title="">
          <div className="stack">
            <div className="segmented-wrap">
              <span className="segmented-label">发布分类</span>
              {categories.length > 0 ? (
                <Segmented
                  className="neo-segmented"
                  options={categories.map((item) => ({ value: item.id, label: item.name }))}
                  value={categoryId}
                  onChange={(value) => setCategoryId(Number(value))}
                />
              ) : (
                <EmptyState text="暂无可选分类" />
              )}
            </div>

            <div className="segmented-wrap compose-tag-wrap">
              <span className="segmented-label">标签（支持搜索与新建）</span>
              <ConfigProvider
                theme={{
                  token: {
                    colorPrimary: "#111111",
                    colorInfo: "#111111",
                    colorPrimaryHover: "#111111",
                    colorPrimaryActive: "#111111",
                    controlOutline: "rgba(0,0,0,0)",
                  },
                  components: {
                    Select: {
                      activeBorderColor: "#111111",
                      hoverBorderColor: "#111111",
                      activeOutlineColor: "rgba(0,0,0,0)",
                      optionSelectedBg: "#e3e3e3",
                      optionActiveBg: "#efefef",
                      optionSelectedColor: "#111111",
                      multipleItemBg: "#efefef",
                      multipleItemBorderColor: "#111111",
                      selectorBg: "#ffffff",
                    },
                  },
                }}
              >
                <Select
                  mode="multiple"
                  className="compose-tag-select"
                  classNames={{ popup: { root: "compose-tag-dropdown" } }}
                  popupClassName="compose-tag-dropdown"
                  value={normalizedTagIds}
                  options={tags.map((item) => ({ value: item.id, label: item.name }))}
                  placeholder="搜索已有标签，或在下方新建"
                  showSearch
                  optionFilterProp="label"
                  filterOption={(input, option) => String(option?.label || "").toLowerCase().includes(input.toLowerCase())}
                  onChange={(values) => setSelectedTagIds(values.map((value) => Number(value)))}
                  onSearch={setTagSearch}
                  dropdownRender={(menu) => (
                    <div>
                      {menu}
                      <div className="compose-create-tag">
                        <NeoInput
                          value={newTagName}
                          onChange={(e) => setNewTagName(e.target.value)}
                          placeholder="新建标签名"
                        />
                        <NeoButton type="button" onClick={createTag} disabled={submitting}>
                          新建
                        </NeoButton>
                      </div>
                    </div>
                  )}
                />
              </ConfigProvider>
            </div>

            <div className="row-actions">
              <NeoButton style={{ marginLeft: "auto" }} type="button" variant="accent" onClick={publishPost} disabled={submitting}>
                确认发布
              </NeoButton>
            </div>
          </div>
        </NeoCard>
      )}
    </div>
  );
}
