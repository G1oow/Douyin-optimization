# AGENTS.md

本文件面向在本仓库中工作的 AI 代理与人类协作者，说明本仓库的形态、构建方式与硬性约定。

> 事实优先：本文件由现有代码与配置归纳而来。当本文件与代码冲突时，以既有写法为准，并在改动后回头修正本文件。

---

## 1. 仓库定位

- 本仓库是 [WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript) 中 `scripts-vite/抖音优化` 的**独立二开副本**，已把该脚本依赖的共享代码与构建基础设施一并内联，可脱离原 monorepo 独立安装依赖与构建。
- 来源快照：`WhiteSevs/TamperMonkeyScript@d72ea4b6ad763137d5983f121de4301cd15e280a` 的 `scripts-vite/抖音优化` 目录。
- 分支约定：长期分支为 **`main`**（稳定 / 发布）与 **`dev`**（日常开发）。日常修改直接提交并推送到 `dev`；`dev` 通过 PR 合入 `main`。禁止直接在 `main` 上修改或直推，不新建、不推送其他长期分支。

---

## 2. 目录结构

```
.
├─ package.json                  # 根：统一依赖 + 转发脚本
├─ pnpm-workspace.yaml           # 工作区：scripts-vite/**
├─ .npmrc / .oxfmtrc.jsonc       # 包管理器与格式化配置
├─ vite.utils.mts                # 构建期工具（ViteUtils / GetLib）
├─ tsconfig.json / tsconfig.node.json
├─ types/global.d.ts             # 根全局类型
├─ lib/                          # 构建期本地库（CoverUMD、Utils、DOMUtils、pops、Qmsg、Element-Plus、DataPaging）
├─ script-components/
│  └─ components/                # 跨脚本共享的运行时组件（设置面板、Hook、DOM/请求工具）与 vite.config.base.mts
└─ scripts-vite/
   └─ 抖音优化/                   # 只维护这一个脚本子包
      ├─ src/                    # 入口 entrance.ts；main/(PC) setting/ api/ hook/ router/ utils/
      ├─ types/                  # 站点数据 d.ts
      ├─ vite.config.ts          # GenerateUserConfig({ projectDirName, monkeyOption })
      ├─ tsconfig.json / tsconfig.node.json
      ├─ .gitignore / .prettierignore
      └─ dist/                   # 构建产物（.user.js / .min.user.js / .meta.js）
```

**路径深度是硬约束**：`script-components/components` 必须保持在仓库根的**第二层**，`lib`、`vite.utils.mts` 必须位于仓库根。
原因：`vite.config.base.mts` 与 `tsconfig.base.json` 里写死了 `./../../lib`、`./../../vite.utils.mjs`、`rootDir: "./../../"`。挪动层级会同时破坏别名（`@lib`、`@components`、`@root`）、依赖路径与 TS 根目录推导。

---

## 3. 命令

依赖安装（根目录，**pnpm ≥ 9.14**；`engines.pnpm >= 9.14.0`，`packageManager: pnpm@10.17.1`）：

```bash
pnpm install
```

| 命令（仓库根） | 作用 |
| --- | --- |
| `pnpm build` | 格式化 → `vue-tsc --noEmit` → `vite build` → 产物格式化 |
| `pnpm build:min` | 同上并压缩（`.min.user.js`） |
| `pnpm build:all` | 普通 + 压缩两版（`--no-empty-outDir`） |
| `pnpm build:all-new` | 同上（当前版本号来自 `package.json`，不再生成时间版本号） |
| `pnpm build:watch` / `build:no-cache` | 监听构建 / 清缓存后构建 |
| `pnpm dev` | `vue-tsc --noEmit && vite --force`，本地热更（含 mkcert） |
| `pnpm format` / `format:dist` | 只格式化源码 / 只格式化产物 |
| `pnpm check` | `format` + `vue-tsc` |

根脚本通过 `pnpm --filter ./scripts-vite/抖音优化 run <script>` 转发；也可在子包目录内直接执行同名脚本。

- **构建必须经 npm/pnpm 脚本触发**（`pnpm build` 等）。直接 `npx vite build` 会因缺少 `npm_lifecycle_event` 让 `vite-plugin-env-command` 抛 `npm_config_argv is not defined`。
- 类型错误必须修掉，不要用 `// @ts-nocheck` 绕过；`build`/`dev` 前都会跑 `vue-tsc`。

---

## 4. 版本号与产物

- `@version` 取自仓库根 `package.json` 的 `version`（语义化版本，如 `1.2.1`）。发版前同步更新该字段并打对应 tag `v<version>`；不要再使用时间版本号。**不要手改 `dist/` 里的版本号**，也不要在源码里硬编码版本。
- 产物：`dist/抖音优化.user.js`、`抖音优化.min.user.js`、`抖音优化.meta.js`、`抖音优化.min.meta.js`、`*.meta.local.user.js`（本地调试用，已被 `.gitignore` 忽略）。
- 构建日志里出现 `git path not exists 'scripts-vite/抖音优化/dist/...'` 属正常（首次构建或该版本尚未入库时）。
- 本仓库**提交 `dist/`**（与上游该脚本一致），便于直接通过 raw/jsDelivr 安装。

---

## 5. 导入与路径别名

| 别名 | 指向 |
| --- | --- |
| `@/*` | `scripts-vite/抖音优化/src/*` |
| `@/env` | 业务代码取环境能力的唯一出口（`src/env.ts`） |
| `@components/*` | `script-components/components/src/*` |
| `@lib/*` | `lib/*` |
| `@root/*` | 仓库根 |

- 业务代码只从 `@/env` 取环境能力，不要满屏 `@components/env.base`。
- 只导入类型时用 `import type`。
- `.mjs` 后缀是刻意的（TS 里指向 `.mts`），不要把 `.mjs` 改成 `.mts`。
- `ViteGM` 是 vite-plugin-monkey 的 clientAlias，`@grant` 会按用到的 API 自动补全。

---

## 6. 编码约定（沿用上游）

- 模块默认写成 `export const Xxx = { ... }` 的对象命名空间，而不是 class。
- 功能三件套：主逻辑 + `XxxBlock`（屏蔽）+ `css/block.css`，由主逻辑用 `addStyle(blockCSS)` / `Panel.execMenuOnce` 挂载。
- 回调返回「可清理物」（`() => void` 或样式元素），便于统一回收；不要在 `init()` 里无幂等保护地重复注册监听/劫持。
- 设置面板：key/dynamicKey 必须与 `Panel.execMenu`/`execMenuOnce` 的使用一致；面板声明放 `src/setting/view/*`。
- 日志用 `log.*` / `Qmsg.*`；DOM 用 `@whitesev/domutils` 与 `src/env.ts` 导出的 `$`/`$$`；网络走 `httpx`，不要直接 `fetch`/`GM_xmlhttpRequest`（除非该处上游已有此写法）。
- 长 CSS 放 `.css` 文件用 `?raw` 引入，不要在 TS 里堆长 CSS 字符串。
- 仅 `void 0` 可用作 `undefined` 的写法；不要用 `void func()` 调用函数。
- 格式化交给 oxfmt（`pnpm format`）：双引号、分号、`printWidth: 120`、`tabWidth: 2`、`endOfLine: crlf`。**不要手改换行符/引号/折行**。

---

## 7. Git 与协作

- **分支**：长期分支只有 `main`（稳定 / 发布）与 `dev`（日常开发）。日常源码改动直接在 `dev` 上提交并推送，不新建、不推送其他长期分支；禁止直接在 `main` 上修改或直推。发版时先发起 `dev` → `main` 的 PR，合入后再在 `main` 上打 tag。
- 提交信息：Conventional Commits（`type(scope): description`），描述默认中文，例如 `fix(抖音优化): ...`、`chore: ...`。
- 作者身份用本机 `gitconfig`，不要覆盖 `--author` / `user.name`。
- 不要提交：`node_modules`、`*.meta.local.user.js`、`vite.config.ts.timestamp*`、编辑器目录。
- 提交前自查：`pnpm install` 后 `pnpm check`（或 `pnpm build`）通过；改动了设置项时同步更新 `README.md`。
- 不要直接修改 `lib/` 与 `script-components/` 之外的复制来源；`lib/` 中的第三方库为构建期快照。

### 远端与上游对照

- `origin` 与 `upstream` 都指向本仓库（`G1oow/Douyin-optimization`），不配置指向原始 monorepo 的远端。
- 需要对照或同步原始仓库时，临时指定仓库地址即可，无需添加远端：

```bash
git fetch https://github.com/WhiteSevs/TamperMonkeyScript.git d72ea4b6ad763137d5983f121de4301cd15e280a
git diff FETCH_HEAD -- scripts-vite/抖音优化
```

同步原始仓库改动时**只取 `scripts-vite/抖音优化` 目录**（`git checkout FETCH_HEAD -- scripts-vite/抖音优化` 后按需合并）；共享基础设施（`lib/`、`script-components/`、`vite.utils.mts`、`.oxfmtrc.jsonc`）如需更新，同样从原始仓库对应路径取，并保持第 2 节的层级不变。

---

## 8. 反模式清单

- ❌ 在业务代码里直接 `GM_getValue` / `GM_setValue`（走 `Panel.getValue` / `Panel.setValue`）
- ❌ 直接 `fetch` / `GM_xmlhttpRequest`（走 `httpx`）
- ❌ 业务文件直接 `@components/env.base`（走 `@/env`）
- ❌ 自己写弹窗/面板 DOM（用 `pops` 与 `UI*` 工厂）
- ❌ 把 `.mjs` 导入改成 `.mts`
- ❌ 手改 `dist/` 或源码里的版本号
- ❌ 改换行符为 LF、改引号风格、手动折行
- ❌ 只为「更现代」就把对象命名空间重构成 class
- ❌ 面板 `key` 与 `execMenu` 的 `key` 不一致（功能静默失效）
- ❌ 移动 `lib/`、`script-components/`、`vite.utils.mts` 的目录层级
---

## 9. CI 与发版（GitHub Actions）

| 工作流 | 触发 | 做什么 |
| --- | --- | --- |
| `.github/workflows/ci.yml` | push `dev` / `main`、PR 到 `dev` / `main` | 安装依赖 → `oxfmt --check` 格式检查 → `vue-tsc --noEmit` → `pnpm build:all` 构建校验（不上传任何产物） |
| `.github/workflows/release.yml` | push tag `v*` | `pnpm build:all` → 读取产物的 `@version` → 把 `scripts-vite/抖音优化/dist` 提交回 `main` → 创建/更新 GitHub Release 并上传 4 个产物附件 |

发版流程：

```bash
git tag v1.2.1
git push origin v1.2.1
```

- 发版前先把 `dev` 通过 PR 合入 `main`（禁止从 `dev` 直推 `main`）；`release.yml` 只接受位于 `main` 上的 tag，并只把 `dist/` 回写到 `main`。
- tag 与用户脚本版本号一致，均为仓库根 `package.json` 的 `version`（语义化版本，如 `v1.2.1`）。发版前先更新 `package.json` 的 `version`，并打相同的 tag；`release.yml` 会从构建产物的 `@version` 读取该值。
- Release 附件：`抖音优化.user.js`、`抖音优化.min.user.js`、`抖音优化.meta.js`、`抖音优化.min.meta.js`；同时产物会作为 `dist/` 提交进 `main`，raw/jsDelivr 安装链路保持可用。
- 由 `GITHUB_TOKEN` 推送的回写提交**不会**再触发 CI（GitHub 限制），因此回写后无需等待校验。
- 两个工作流都先执行 `git config --global core.autocrlf true`：`.oxfmtrc.jsonc` 要求 `endOfLine: crlf`，而仓库索引里存的是 LF，不设该配置会导致 Linux runner 上格式检查/回写出现整文件差异。
- workflow 里不要直接跑 `npx vite build`，一律走 `pnpm build` / `pnpm build:all`（见第 3 节）。
