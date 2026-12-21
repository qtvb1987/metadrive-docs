# MetaDrive 在线文档（静态站）

这是 MetaDrive 文档中心的**独立发布仓库**，纯静态、无后端依赖，用于部署到 Gitee Pages / GitHub Pages / 任意静态托管。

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

改完保存、提交、push，再到 Gitee Pages 点一次「更新」即可。

## 部署到 Gitee Pages

1. 在 Gitee 新建一个**公开**仓库，例如 `metadrive-docs`（需账号已实名认证）。
2. 按下面「推送命令」把本目录内容推上去。
3. 进入仓库 → 服务 → Gitee Pages：
   - 部署分支：`main`
   - 部署目录：`/`（文件就在根目录）
   - 勾选强制 HTTPS，点「启动」。
4. 访问地址：`https://qingjiawen.gitee.io/metadrive-docs/`
5. 以后每次 push 更新，**都要手动**回这里点一次「更新」，免费版不会自动部署。

## 推送命令（在确认无误后执行）

```bash
cd /e/WorkBuddy/2026-12-21-14-18-15/metadrive-docs
git init
git add -A
git commit -m "chore: 初始化 MetaDrive 文档站独立发布仓库"
git branch -M main
git remote add origin https://gitee.com/qingjiawen/metadrive-docs.git
git push -u origin main
```

注意：远端仓库要先在 Gitee 网页上建好（公开、不要勾选初始化 README，否则首次 push 会冲突；若勾选了，先 `git pull --rebase origin main`）。

## 内容更新流程

1. 在主项目改 `docs/*.md`；
2. 主项目根目录执行 `python docs/build-docs-site.py` 重新生成 `web/docs/assets/content.js`；
3. 把 `platform/web/docs/` 下的 `index.html` 和 `assets/` 整体覆盖到本仓库对应位置；
4. 按上节重新配置 `adminUrl`（若主项目那边已改过，注意保留本仓库的发布值）；
5. 提交、push、到 Pages 点「更新」。

## 说明

- `content.js` 正文里的 `localhost:9401` 是文档叙述文字（本地运行、接口示例），不是功能依赖，面向外部访客时不影响使用。
- 本仓库只含静态文档，不含任何源码、数据库配置或密钥，可安全公开。
