# Mac 实机验收清单（TESTING.md）

在装有最新版 Sketch 的 Mac 上执行。安装：

```bash
git pull && npm install && npm run build
open xmeasure.sketchplugin      # 或 npx skpm-link + 重启 Sketch
npx skpm log -f                 # 另开终端跟踪插件日志
```

准备一个测试文档：1 个页面、2+ 个画板；画板内含矩形（带填充/描边/圆角/阴影）、
文本（自定字体/字号/行高/字间距）、嵌套 Group、Symbol 实例、一个 Slice、
一个渐变填充图层、一个半透明图层；文档定义 2+ 个 Color Variables。

## 0. 安装与命令注册

- [ ] 菜单 Plugins → xmeasure 出现全部 14 项命令，分组与快捷键与 README 表一致
- [ ] 无选中时运行 Mark Sizes → 出现 "Select at least one layer." toast（切中文设置后为中文）

## 1. 标注命令（M1/M2）

- [ ] **Overlay ⌃⇧1**：选中矩形 → 半透明橙色覆盖块 + 1px 边框；再次执行 → 不叠加（替换）
- [ ] **Sizes ⌃⇧2**：出现宽/高标尺（端线 + 白字橙底标签），数值 = 图层尺寸/倍率 + 单位；
      设置改为 @2x + dp 后重新标注 → 数值减半、单位 dp
- [ ] 靠近画板顶边的图层标宽 → 标尺自动翻到下方（不出画板）
- [ ] **尺寸标签宽度自适应**：如 "286px" 底色气泡紧贴文字，无多余留白、无异常字距
- [ ] **Spacings ⌃⇧3**：单选图层 → **上下左右四边**到画板边缘的距离都标注；
      选两个相离图层 → 水平/垂直间距；选父容器+子图层 → 四向内边距
- [ ] 间距标注数值**不压在红线上**，偏到线的一侧（默认线上方，设置里可改默认方向）
- [ ] 选中一个间距标注 → 工具条 上/下/左/右 方向按钮**变可用**，点击把该标注值移到对应方位
- [ ] 跨画板选两层 → 提示，不产生标注
- [ ] **Properties ⌃⇧4**：圆角对话框气泡 + 底部三角**指向被标注元素**；默认只含填充色、
      透明度、圆角三项；数值为**纯值**（无 fill:/radius: 等形状说明前缀）；色值命中
      Color Variable 时显示 `色名 (#HEX)`；靠边时气泡自动翻到另一侧
- [ ] 设置里勾选更多属性项 → 气泡内容相应增加（配置生效）
- [ ] **工具条不被遮挡**：打开工具条时全部按钮完整可见，无被标题栏裁切
- [ ] **Note ⌃⇧5**：弹输入框 → 生成编号徽章 + 黄色便签；再次对同一图层执行 → 预填旧文本、编号不变
- [ ] **Coordinates ⌃⇧6**：图层左上角十字线 + "x, y" 标签
- [ ] **Make Exportable ⌃⇧E**：选 iOS → 图层 Export 面板出现 1x/2x@2x/3x@3x png
- [ ] **Toggle Hidden ⌃⇧H / Locked ⌃⇧L**：所有 `#` 标注整体显隐/锁定往复
- [ ] 每个标注命令后 ⌘Z 一次性完整撤销
- [ ] 标注图层选中后再执行标注命令 → 不会给标注加标注

## 2. WebView（M4）

- [ ] **Toolbar ⌃⇧B**：浮动工具条出现/再次执行关闭；置顶、失焦隐藏、位置记忆
- [ ] 无选中时标注类按钮禁用，选中后启用（SelectionChanged 推送）
- [ ] 每个按钮触发对应命令；⚙ 打开设置窗口
- [ ] **Settings**：修改单位/倍率/颜色格式/位置/属性项/语言 → Save → toast；重开窗口值保持；
      新标注按新设置渲染
- [ ] Color Names 文本框粘贴 `[{"name":"Primary","color":"#FF5500"}]` 保存 → 属性标注显示色名

## 3. 规格导出（M3）

- [ ] **Export Spec ⌃⇧X**：目录选择器 → 生成 `<文档名>-spec/`；完成后 Finder 定位
- [ ] 选中 1 个画板导出 → 只含该画板；无选中 → 当前页全部画板
- [ ] preview/ 内画板 PNG 清晰（@2x）且**不含**任何 `#` 标注；导出后画布上标注恢复可见
- [ ] index.html 直接双击可在浏览器打开（数据经 SMApp(...) 内联注入，无控制台错误）
- [ ] 查看器（原版 template.html）：画板列表、点选图层查属性与 CSS、复制、悬停测距、
      单位/倍率切换、百分比、备注显示、切图下载全部可用；语言设为 zh-cn 时界面为中文
- [ ] assets/ 含 exportable 图层的 1x/2x/3x 切图，命名含 @2x/@3x 后缀（Android 预设含 drawable-* 目录）
- [ ] 含 Symbol 实例的画板：实例整体 + 其内部图层均可在查看器中点选；master 为切图时资产只导出一份
- [ ] 渐变图层的 CSS 含 linear-gradient；半透明图层含 opacity

## 4. 已知待核实点（首次联调时确认）

按 `src` 内注释标记 `(verify)`：

1. `new Group({parent, frame:(0,0,1,1)})` + 子图层画板坐标 + `adjustToFit()` 的坐标保持
2. `Text.fixedWidth = true` 后 `adjustToFit()` 是否按固定宽度重排高度（note 卡片换行）
3. `sketch.export` 非 1x 输出文件名的 `@Nx` 后缀规则（preview/assets 改名逻辑兜了多种候选）
4. `layer.sharedStyle.name` getter 是否可用
5. `instance.detach({recursively:true})` 返回替换 Group（walker 符号展开）
6. frame:false 无边框工具条能否拖动；不能则去掉 frame:false 用系统标题栏
7. `layer.sketchObject.font().defaultLineHeightForFont()` / `fontPostscriptName()` 原生桥调用（行高/字体名回退已内置）

任何一条不符 → 对应文件均单点隔离，修复面很小。首次联调建议按 0→1→2→3 顺序过。
