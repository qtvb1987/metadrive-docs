# MetaDrive 在线文档（静态站）

这是 MetaDrive 文档中心的**独立发布仓库**，纯静态、无后端依赖，用于部署到 GitHub Pages。

- **线上地址**：https://qtvb1987.github.io/metadrive-docs/
- **GitHub 仓库**：https://github.com/qtvb1987/metadrive-docs （公开）
- **Gitee 镜像**：https://gitee.com/qingjiawen/metadrive-docs （公开，仅作备份/镜像）

> ⚠️ Gitee Pages 已于 2024 年 5 月下线（CODING Pages 也于 2025 年 9 月停服），不要再按旧教程找 Gitee Pages 入口。本站实际由 **GitHub Pages** 提供，push 后自动构建，无需手动点「更新」。

> 内容权威源在主项目的 `platform/web/docs/`；本仓库是发布快照。更新文档时请从主项目同步，不要只改这里。

## 目录结构

```
.
├── index.html                              # 页面入口
├── assets/
│   ├── style.css
│   ├── app.js                              # 渲染 + 管理后台链接逻辑
│   ├── content.js                          # 全部文档内容（由 build-docs-site.py 生成）
│   └── 在线考试并发压力测试汇报.pptx        # 正文里的下载链接目标
└── .nojekyll
```

## 部署前必做：配置管理后台地址

打开 `index.html` 顶部：

```js
window.DOC_CONFIG = { adminUrl: '' };
```

- **后台对外可访问**：填实际地址，结尾带 `/`，例如 `https://platform.example.com/`。顶部导航和页脚的「管理后台」链接会指向它。
- **后台不公开 / 只想发布文档**：保持 `''`。两处「管理后台」入口会自动隐藏，不会出现坏链接。

## 内容更新流程（重要）

### 第 1 步：从主项目同步内容

1. 在主项目改 `docs/*.md`；
2. 主项目根目录执行 `python docs/build-docs-site.py` 重新生成 `web/docs/assets/content.js`；
3. 把 `platform/web/docs/` 下的 `index.html` 和 `assets/` 整体覆盖到本仓库对应位置；
4. 检查 `index.html` 的 `adminUrl`（本仓库的发布值可能被主项目覆盖，按上节确认）。

### 第 2 步：本地提交

```bash
cd /e/WorkBuddy/2026-12-21-14-18-15/metadrive-docs
git add -A
git commit -m "docs: 更新文档内容"
```

### 第 3 步：推送到 Gitee（正常可用）

```bash
git push origin main
```

### 第 4 步：推送到 GitHub（触发 Pages 自动部署）

**优先试 git push：**

```bash
git push github main
```

**如果报 SSL handshake / CONNECT tunnel 502**（本机代理会挡 github.com 的 git 协议，但 `api.github.com` 通），改用 GitHub API 上传。下面的脚本会把本仓库所有文件覆盖上传到远端（token 从本机 Git 凭据读取，不回显）：

```bash
TOKEN=$(printf 'protocol=https\nhost=github.com\n\n' | git credential fill 2>/dev/null | grep '^password=' | cut -d= -f2-)
cd /e/WorkBuddy/2026-12-21-14-18-15/metadrive-docs
for f in $(git -c core.quotepath=false ls-tree -r --name-only HEAD); do
  base64 -w0 "$f" > /tmp/b64.txt
  B64BIN=$(cat /tmp/b64.txt)
  B64BIN="$B64BIN" node -e 'process.stdout.write(JSON.stringify({message:"docs: 更新文档内容",content:process.env.B64BIN,encoding:"base64",branch:"main"}))' > /tmp/content_req.json
  ENC=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$f")
  curl -sS -o /tmp/put_resp.json -w "%{http_code}  $f\n" --max-time 40 -X PUT \
    -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" -H "User-Agent: workbuddy" \
    --data-binary @/tmp/content_req.json \
    "https://api.github.com/repos/qtvb1987/metadrive-docs/contents/$ENC"
done
```

> 注：contents API 的 PUT 对已存在文件会自动用当前 sha 更新，无需手动传 sha；返回 `200`（更新）或 `201`（新建）即成功。

### 第 5 步：验证

打开 https://qtvb1987.github.io/metadrive-docs/ ，等几十秒构建完成后刷新。GitHub Pages 是自动构建，**不需要手动点任何「更新」按钮**。

## 说明

- `content.js` 正文里的 `localhost:9401` 是文档叙述文字（本地运行、接口示例），不是功能依赖，面向外部访客时不影响使用。
- 本仓库只含静态文档，不含任何源码、数据库配置或密钥，可安全公开。
- 主项目仓库 `meta-drive`（含数据库/Redis 密码配置）务必保持私有，不要公开。
