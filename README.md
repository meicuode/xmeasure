# xmeasure

[![Build](https://github.com/meicuode/xmeasure/actions/workflows/build.yml/badge.svg)](https://github.com/meicuode/xmeasure/actions/workflows/build.yml)

为**最新版 Sketch** 重写的设计稿标注/交付插件，功能对齐经典的
[Sketch Measure](https://github.com/utom/sketch-measure)（多年未维护，已无法在新版 Sketch 上运行）。
插件本体基于现代 Sketch JS API（`require('sketch')`）+ skpm + TypeScript 全新实现。

## 功能

| 功能 | 菜单命令 | 快捷键 |
|------|----------|--------|
| 浮动工具条（WebView） | Toolbar | ⌃⇧B |
| 覆盖标注 | Mark Overlay | ⌃⇧1 |
| 尺寸标注（宽/高标尺 + 数值） | Mark Sizes | ⌃⇧2 |
| 间距标注（1 层→画板四边；2 层→间距/内边距） | Mark Spacings | ⌃⇧3 |
| 属性标注（填充/描边/圆角/阴影/字体… 可配置） | Mark Properties | ⌃⇧4 |
| 备注标注（编号气泡） | Mark Note | ⌃⇧5 |
| 坐标标注 | Mark Coordinates | ⌃⇧6 |
| 一键可导出（iOS/Android/Web 切图预设） | Make Exportable | ⌃⇧E |
| 显示/隐藏全部标注 | Toggle Marks Hidden | ⌃⇧H |
| 锁定/解锁全部标注 | Toggle Marks Locked | ⌃⇧L |
| 色名管理（文档色板 + 自定义映射） | Color Names… | — |
| 设置（单位/倍率/颜色格式/标注位置/属性项/语言） | Settings… | — |
| 导出 HTML 规格文档 | Export Spec… | ⌃⇧X |

标注是真实图层：以 `#` 前缀命名的分组放在画板内，重复标注同一图层会**替换**旧标注
（绑定关系存储在图层 Settings 中，随文档保存）。导出规格时 `#` 图层自动排除。

## 开发（Windows / macOS 均可构建）

要求：Node.js ≥ 16（推荐 16/18/20）。

```bash
npm install
npm run build        # 产出 xmeasure.sketchplugin
npm run typecheck    # tsc --noEmit
npm test             # 纯逻辑单测（无需 Sketch）
```

> `build` 脚本内置 `NODE_OPTIONS=--openssl-legacy-provider`：@skpm/builder 基于
> webpack 4，其 md4 hash 在 Node 17+/OpenSSL 3 上需要此开关。

## 持续集成

每次推送/PR 到 `main`，GitHub Actions（`.github/workflows/build.yml`）会用**最新版 Node**
在 Linux 上跑 `npm ci → typecheck → test → build`，并把产出的 `xmeasure.sketchplugin`
作为构建工件（artifact）上传。skpm 构建是纯 Node/webpack，不依赖 macOS/Sketch，故可在
Linux runner 编译；下载工件在 Mac 上双击即可安装。也可在 Actions 页手动触发
（workflow_dispatch）。

## 发布 Release

推一个 `v*` 标签即可触发 `.github/workflows/release.yml`：构建 → 打包
`xmeasure-<版本>.zip` → 自动创建 GitHub Release 并附带该 zip。用脚本一步完成
（会校验标签与 `package.json` 版本一致、防止重复标签）：

```bash
# 先在 package.json 里升 version，然后：
node scripts/release.js            # 标签取 v<package.json version>
```

用户从 Releases 页下载 zip，解压后双击 `xmeasure.sketchplugin` 安装。

## 在 Mac 上安装联调

```bash
git clone <本仓库> && cd skmeasure
npm install
npm run build
open xmeasure.sketchplugin        # 双击安装；或 npx skpm-link 软链开发模式
npm run watch                     # 热重载：保存即重建，Sketch 自动重载插件
```

查看插件日志：`npx skpm log -f`，或 Console.app 过滤 "Sketch"。

## 导出规格文档

`Export Spec…` → 选择输出目录 → 生成：

```
<文档名>-spec/
├── index.html      # 交互式查看器（点选图层看属性/CSS/复制，悬停测距，下载切图）
├── data.js         # 全部画板/图层数据（原版 Sketch Measure 数据协议）
├── preview/        # 画板 @2x 预览图
└── assets/         # exportable 图层按其导出格式渲染的切图
```

> 注：交互式查看器模板 vendored 自原版 Sketch Measure（MIT，见 NOTICE.md），
> 位于 `assets/viewer/`；模板缺失时导出一个降级版 index.html（数据完整可用）。

## 目录结构

```
src/
├── manifest.json    # 命令/快捷键/菜单
├── commands/        # skpm 命令入口（瘦 shim）
├── core/            # 设置、单位、颜色、几何、色名、i18n（纯逻辑可单测）
├── marks/           # 标注引擎：注册/替换、标签/标尺工厂、各标注实现
├── spec/            # 规格导出：提取、CSS 生成、schema 编码、遍历、导出管线
└── panel/           # WebView 工具条/设置窗口与消息桥
resources/           # 自包含的 panel.html / settings.html
assets/viewer/       # vendored 规格查看器模板（原版 MIT）
test/                # Jest 纯逻辑测试（Windows 可跑）
```

## License

MIT（见 LICENSE）。规格查看器模板来自 utom/sketch-measure（MIT），署名见 NOTICE.md。
