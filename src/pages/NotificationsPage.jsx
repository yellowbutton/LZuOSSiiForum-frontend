import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { EmptyState, NeoButton, NeoCard, StatusPill } from "../components/Neo";

export default function NotificationsPage({ canUse, onUnreadRefresh }) {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [commentMap, setCommentMap] = useState({});

  const toCommentId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
  };

  const isPostCommentNotice = (item) => item?.type === "post_comment" || item?.type === "comment_on_post";
  const isCommentReplyNotice = (item) => item?.type === "comment_reply";

  const renderNotificationCommentBlock = (item) => {
    const noticeCommentId = toCommentId(item?.comment_id);
    if (!noticeCommentId) {
      return null;
    }

    const newComment = commentMap[noticeCommentId];
    if (isCommentReplyNotice(item)) {
      const parentId = toCommentId(newComment?.parent);
      const originComment = parentId ? commentMap[parentId] : newComment || null;
      return (
        <div className="notification-detail-box stack">
          <p>
            原评论：{originComment ? originComment.content : "加载中..."}
          </p>
          <p>
            新评论：
            {parentId
              ? (newComment ? newComment.content : "加载中...")
              : (item.content || "请前往文章查看完整回复")}
          </p>
        </div>
      );
    }

    if (isPostCommentNotice(item)) {
      return (
        <div className="notification-detail-box stack">
          <p>{item.content}</p>
          <p>新评论：{newComment ? newComment.content : "加载中..."}</p>
        </div>
      );
    }

    return null;
  };

  const getNotificationTarget = (item) => {
    if (!item?.post_id) {
      return "";
    }
    return item.comment_id ? `/posts/${item.post_id}#comments-section` : `/posts/${item.post_id}`;
  };

  const goToNotification = async (item) => {
    const target = getNotificationTarget(item);
    if (!target) {
      return;
    }

    try {
      if (!item.is_read) {
        await api.readNotification(item.id);
        onUnreadRefresh?.();
      }
      navigate(target);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const load = () => {
    api
      .notifications("?page=1&page_size=20")
      .then((res) => {
        setList(res.results || []);
        onUnreadRefresh?.();
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    if (canUse) {
      load();
    }
  }, [canUse]);

  useEffect(() => {
    if (!canUse || list.length === 0) {
      return;
    }

    let cancelled = false;

    const fetchMissingComments = async () => {
      const noticeCommentIds = [
        ...new Set(
          list
            .filter((item) => (isPostCommentNotice(item) || isCommentReplyNotice(item)) && item.comment_id)
            .map((item) => toCommentId(item.comment_id))
            .filter((id) => id !== null)
        ),
      ];

      if (noticeCommentIds.length === 0) {
        return;
      }

      const missingNoticeIds = noticeCommentIds.filter((id) => !commentMap[id]);

      const noticeEntries =
        missingNoticeIds.length > 0
          ? await Promise.all(
              missingNoticeIds.map(async (id) => {
                try {
                  const data = await api.commentDetail(id);
                  return [id, data];
                } catch {
                  return [id, null];
                }
              })
            )
          : [];

      if (cancelled) {
        return;
      }

      const noticeAdditions = {};
      noticeEntries.forEach(([id, data]) => {
        if (data) {
          noticeAdditions[id] = data;
        }
      });

      const resolvedMap = { ...commentMap, ...noticeAdditions };

      const parentIds = [
        ...new Set(
          noticeCommentIds
            .map((id) => toCommentId(resolvedMap[id]?.parent))
            .filter((parentId) => parentId !== null && !resolvedMap[parentId])
        ),
      ];

      const parentEntries =
        parentIds.length > 0
          ? await Promise.all(
              parentIds.map(async (id) => {
                try {
                  const data = await api.commentDetail(id);
                  return [id, data];
                } catch {
                  return [id, null];
                }
              })
            )
          : [];

      if (cancelled) {
        return;
      }

      const parentAdditions = {};
      parentEntries.forEach(([id, data]) => {
        if (data) {
          parentAdditions[id] = data;
        }
      });

      const additions = { ...noticeAdditions, ...parentAdditions };
      if (Object.keys(additions).length === 0) {
        return;
      }

      setCommentMap((prev) => ({ ...prev, ...additions }));
    };

    fetchMissingComments().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [canUse, list, commentMap]);

  if (!canUse) {
    return <NeoCard title="通知">请先登录后查看通知。</NeoCard>;
  }

  return (
    <NeoCard
      title="通知"
      right={
        <NeoButton
          variant="accent"
          onClick={async () => {
            await api.readAllNotifications();
            onUnreadRefresh?.();
            load();
          }}
        >
          全部已读
        </NeoButton>
      }
    >
      {error && <p className="text-error">{error}</p>}
      {list.length === 0 && <EmptyState text="暂无通知" />}
      <div className="stack">
        {list.map((item) => (
          <NeoCard
            key={item.id}
            title={item.title}
            right={<StatusPill kind={item.is_read ? "neutral" : "ok"}>{item.is_read ? "已读" : "未读"}</StatusPill>}
          >
            {renderNotificationCommentBlock(item) || <p>{item.content}</p>}
            <div className="meta-line">
              <span>类型 {item.type}</span>
              <span>触发者 {item.actor?.username || "系统"}</span>
            </div>
            <div className="row-actions">
              {!item.is_read && (
                <NeoButton
                  onClick={async () => {
                    await api.readNotification(item.id);
                    onUnreadRefresh?.();
                    load();
                  }}
                >
                  标记已读
                </NeoButton>
              )}
              {getNotificationTarget(item) && (
                <NeoButton variant="ghost" onClick={() => goToNotification(item)}>
                  前往
                </NeoButton>
              )}
            </div>
          </NeoCard>
        ))}
      </div>
    </NeoCard>
  );
}
