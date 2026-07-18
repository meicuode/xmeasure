# NOTICE — 第三方代码署名

## 规格查看器（Spec Viewer）模板

`assets/viewer/` 收录来自 **Sketch Measure**（https://github.com/utom/sketch-measure ，
作者 utom）的 HTML 规格查看器，按其 MIT 协议复用并保留原始版权声明：

- `assets/viewer/template.html` —— 查看器主模板（内联 jQuery/CSS/JS 的 `SMApp`）
- `assets/viewer/i18n/zh-Hans.json`、`zh-Hant.json` —— 查看器界面中文文案
- `assets/viewer/LICENSE.upstream` —— 上游 MIT 协议原文

xmeasure 按该模板约定的数据契约（`SMApp(<!-- data -->)` 注入、`<!-- lang -->`
本地化槽）生成 `index.html`，字段/枚举严格对齐上游数据生产代码。

### 上游协议（MIT）

```
MIT License

Copyright (c) 2014 utom

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

> vendored 落地方式：`node scripts/vendor-viewer.js`（克隆上游、核对协议、抓取数据契约）
> 然后 `node scripts/vendor-copy.js`（拷 template.html + i18n）。上游 commit 见拷贝脚本输出。

xmeasure 插件本体代码为全新实现（MIT，见根目录 LICENSE），不含上游插件的 CocoaScript 源码。
