# demos/promo — 对外宣传 / 画廊级页面

本目录存放 **独立于主 SPA** 的营销页、画廊体验、Cook/Taste 产出。**不要**在这里 `import` 或复用 `assets/js/app.js` 业务状态。

## 放什么

| 子目录 | 说明 |
|--------|------|
| `gallery-<slug>/` | Cook 或 `@design-taste-frontend` 落地页；入口 `index.html` |
| `gallery-<slug>/refs/` | 参考图（可选） |
| `gallery-<slug>/cook/` | Cook 轮次对比、评委截图（Agent 生成时可落盘） |
| `intro/` | 产品介绍单页（花叔 / oil-ui 等） |

仓外超大视频/3D 资源：在 README 写外链即可，不必进 git。

## 工作流

见 [`docs/dev/ui-design-workflows.md`](../../docs/dev/ui-design-workflows.md) §1。

安装 Cook：

```powershell
cd E:\selfwork\goalflow
.\scripts\dev\install-cook-skill.ps1
```

## 硬边界

- 不改 `index.html` 主入口与八处 `?v=`（除非新增 **独立** demo 页，不动主壳引用）。  
- 色值优先自建变量或局部 `<style>`；**禁止**把本目录实验色倒灌进 `assets/css/tokens.css`。  
- 发版门禁不自动扫本目录；重要页可手跑 Taste `gate.mjs` 或截图存档。

## 索引

主 demos 列表仍见 [`demos/index.html`](../index.html)；新增 promo 子站后可在该页加一条链接（可选）。