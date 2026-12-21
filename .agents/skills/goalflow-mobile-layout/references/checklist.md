# GoalFlow 移动端排版自检清单

改 `index.html` / `assets/css/**` / 移动相关渲染后，在约 **360px** 与 **900px** 勾选。全部「是」才可宣称移动布局完成。

## 1. 溢出与错位

- [ ] 页面无横向滚动（`document.documentElement.scrollWidth ≈ clientWidth`）
- [ ] 图片/SVG/canvas：`max-width:100%`，高度不撑破
- [ ] flex/grid 子项有 `min-width:0`（或等价），长标题可缩/省略
- [ ] 未用 `overflow:hidden` 裁掉正文或按钮
- [ ] 宽表/预格式化块包在自有横向滚动容器内，不带动整页

## 2. 尺寸和谐

- [ ] 可点高度约 ≥40–44px，相邻间距 ≥8px
- [ ] 同排按钮高度/字号/padding 一致
- [ ] 正文 ≥14–16px；关键输入 ≥16px（防 iOS 缩放）
- [ ] 移动档 gap/padding 已缩小或重排，非桌面数值原样

## 3. 换行与单独成行

- [ ] 短按钮/chip 文案未折成难看两行
- [ ] 标题无「最后一词独占一行」（必要处 nowrap 短语）
- [ ] 工具条不会只剩最后一个控件独占一整行空白
- [ ] `summary` / 折叠标题在小屏可换行或省略，不顶出右缘
- [ ] `white-space:nowrap` 仅用于短且确定放得下的片段

## 4. 布局哲学

- [ ] ≤900 为独立手机态（堆叠/改序/藏次要），非挤窄桌面
- [ ] 多列在窄屏堆叠或横滑容器，不重叠碰撞
- [ ] 导航仍用 mtab / 抽屉 / d-only / peach-topbar，无第二套主导航
- [ ] 固定顶/底栏不遮主内容；考虑 safe-area / dvh

## 5. 交互

- [ ] 无「仅 hover 才能用」的菜单
- [ ] 图标按钮有中文或等价可发现标签
- [ ] 弹窗关闭与主操作触控足够；遮罩/Esc 行为正常

## 6. 本仓交付

- [ ] 改动落在 `mobile.css` / 现有 token，无散落魔法色
- [ ] 静态资源已 bump 六处 `?v=`
- [ ] 结构性约定已有/已补 verify（可选）
- [ ] 非琐碎布局模式已记入 `openmemory.md`（可选）

## 常见反模式 → 修法

| 反模式 | 修法 |
|--------|------|
| 桌面三栏缩成窄屏挤在一起 | 改单列 / 时间轴主屏 + 次要进折叠 |
| `flex-nowrap` + 越加越多按钮 | `flex-wrap` 或「⋯ 更多」或纵向 |
| 子项默认 `min-width:auto` 撑破 | 子项 `min-width:0` + 文本省略 |
| `overflow-x:hidden` 在 `body` 藏问题 | 找超宽元素，修宽度；clip 仅作后门 |
| 折叠 `nowrap` 摘要 | 小屏 `white-space:normal` |
| 短词按钮被挤成两行 | 提高 min-height、nowrap、或减少并列数量 |
