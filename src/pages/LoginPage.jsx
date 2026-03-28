import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { NeoButton, NeoCard, NeoInput } from "../components/Neo";
import { useAuth } from "../state/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "register") {
        await api.register({ username, email, password });
      }
      const data = await api.login({ username, password });
      setUser({ id: data.id, username: data.username });
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  if (user) {
    return (
      <NeoCard title="你已登录">
        <p>当前用户：{user.username}</p>
      </NeoCard>
    );
  }

  return (
    <NeoCard title={mode === "login" ? "登录" : "注册并登录"}>
      <form className="stack" onSubmit={onSubmit}>
        <NeoInput placeholder="用户名" value={username} onChange={(e) => setUsername(e.target.value)} required />
        {mode === "register" && (
          <NeoInput placeholder="邮箱（可选）" value={email} onChange={(e) => setEmail(e.target.value)} />
        )}
        <NeoInput
          type="password"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-error">{error}</p>}
        <div className="row-actions">
          <NeoButton type="submit">提交</NeoButton>
          <NeoButton type="button" variant="ghost" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "切换到注册" : "切换到登录"}
          </NeoButton>
        </div>
      </form>
    </NeoCard>
  );
}
