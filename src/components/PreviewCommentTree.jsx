import { Link } from "react-router-dom";

function PreviewCommentNode({ node, depth = 0 }) {
  return (
    <div className="preview-comment-node" style={{ marginLeft: depth === 0 ? 0 : 14 }}>
      <div className="meta-line">
        <span>#{node.id}</span>
        <span>
          作者
          {node.author?.id ? (
            <Link className="neo-link-inline" to={`/users/${node.author.id}`}>
              {node.author?.username || "匿名"}
            </Link>
          ) : (
            ` ${node.author?.username || "匿名"}`
          )}
        </span>
        <span>赞 {node.like_count || 0}</span>
        <span>回 {node.reply_count || 0}</span>
      </div>
      <p>{node.content}</p>

      {Array.isArray(node.replies) && node.replies.length > 0 && (
        <div className="preview-comment-children">
          {node.replies.map((child) => (
            <PreviewCommentNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function PreviewCommentTree({ comments }) {
  return (
    <div className="preview-comment-tree">
      {(comments || []).map((node) => (
        <PreviewCommentNode key={node.id} node={node} />
      ))}
    </div>
  );
}
