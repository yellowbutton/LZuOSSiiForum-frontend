import { NeoButton, NeoTextarea } from "./Neo";
import { useState } from "react";
import { Link } from "react-router-dom";
import { StatusPill } from "./Neo";
import { getCommentReviewKind, getCommentReviewText } from "../utils/statusText";

function CommentNode({ node, onLike, onReply, replyingTo, setReplyingTo }) {
  const [reply, setReply] = useState("");

  return (
    <div className="comment-node">
      <div className="comment-node-body">
        <div className="comment-inline-row">
          <p className="comment-inline">
            <strong>
              {node.author?.id ? (
                <Link className="neo-link-inline" to={`/users/${node.author.id}`}>
                  @{node.author?.username || "匿名"}
                </Link>
              ) : (
                node.author?.username || "匿名"
              )}
            </strong>
            ：{node.content}
          </p>
          <StatusPill kind={getCommentReviewKind(node)}>{getCommentReviewText(node)}</StatusPill>
        </div>
        <div className="row-actions comment-actions">
          <NeoButton className="comment-action-btn" variant="accent" onClick={() => onLike(node.id)}>
            赞 ({node.like_count ?? 0})
          </NeoButton>
          <NeoButton
            className="comment-action-btn"
            variant="ghost"
            aria-pressed={replyingTo === node.id}
            onClick={() => setReplyingTo(replyingTo === node.id ? null : node.id)}
          >
            回复 ({node.reply_count ?? 0})
          </NeoButton>
        </div>

        {replyingTo === node.id && (
          <form
            className="submit-inline submit-inline-textarea"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reply.trim()) {
                return;
              }
              onReply(node, reply.trim());
              setReply("");
              setReplyingTo(null);
            }}
          >
            <NeoTextarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="回复内容" rows={3} />
            <NeoButton className="comment-action-btn" type="submit">
              发送回复
            </NeoButton>
          </form>
        )}
      </div>

      {Array.isArray(node.replies) && node.replies.length > 0 && (
        <div className="comment-children">
          {node.replies.map((child) => (
            <CommentNode
              key={child.id}
              node={child}
              onLike={onLike}
              onReply={onReply}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentTree({ comments, onLike, onReply }) {
  const [replyingTo, setReplyingTo] = useState(null);

  return (
    <div className="comment-tree">
      {comments.map((node) => (
        <CommentNode
          key={node.id}
          node={node}
          onLike={onLike}
          onReply={onReply}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
        />
      ))}
    </div>
  );
}
