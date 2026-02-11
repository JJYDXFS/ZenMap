# ZenMap Vibe Coding 指南

> 本文档是给 LLM（如 Claude）读的 meta-instruction，指导如何帮助用户通过 vibe coding 构建任意城市的禅意地图。

## 项目概述

ZenMap 是一个像素风/简约风的寺庙道观打卡应用。用户在地图上标记已访问的宗教场所，记录自己的"禅意之旅"。

**核心特性：**
- 交互式地图（Leaflet + 极简瓦片）
- 四类场所：佛教、道教、祠堂、其他
- 点击打卡，localStorage 持久化
- 随机推荐"今日小确幸"
- 功德+1 动画反馈

## 技术栈

- React + TypeScript
- Vite
- react-leaflet
- 纯 CSS（无 UI 框架）
- localStorage

## 构建 ZenMap 的工作流

当用户说"我想做一个 XX 城市的禅意地图"时，按以下步骤进行：

### Step 1: 收集数据

让用户提供一个草稿文件 `temples_draft.md`，格式如下：

```markdown
# [城市]寺庙道观清单（草稿）

## 佛教寺庙
| 名称 | 地址 | 备注 |
|------|------|------|

## 道教宫观
| 名称 | 地址 | 备注 |
|------|------|------|

## 祠堂
| 名称 | 地址 | 备注 |
|------|------|------|

## 其他
| 名称 | 地址 | 备注 |
|------|------|------|
```

如果用户没有数据，可以帮助搜索或建议信息源。

### Step 2: 生成 JSON

将 Markdown 转换为 `src/data/temples.json`：

```json
[
  {
    "id": "唯一英文标识",
    "name": "名称",
    "type": "temple | taoist | shrine | other",
    "lat": 纬度,
    "lng": 经度,
    "mapX": 0,
    "mapY": 0,
    "address": "地址",
    "hours": "开放时间（可选）",
    "ticket": 门票数字（可选）,
    "note": "备注（可选）"
  }
]
```

**重要：** 必须获取准确的经纬度坐标。使用高德/百度地图拾取，或让用户提供。

### Step 3: 调整配置

1. 修改 `src/App.tsx` 中的城市中心点：
   ```typescript
   const CITY_CENTER: [number, number] = [纬度, 经度]
   ```

2. 修改 `index.html` 的标题

3. 可选：修改 `src/index.css` 的配色

### Step 4: 迭代优化

根据用户反馈调整：
- 地图瓦片风格（CartoDB 有多种样式）
- 图标样式（当前用 SVG 小房子）
- 动画效果
- UI 布局

## 设计原则

1. **简单优先** - 不过度工程化，无后端，无社交功能
2. **单用户场景** - localStorage 存储即可
3. **禅意美学** - 低饱和度配色，极简地图，克制动效
4. **像素/简约风格** - 干净的线条，统一的视觉语言

## 常见需求处理

### "换个地图样式"

修改 `TileLayer` 的 url：
- `light_nolabels` - 当前极简无标注
- `dark_nolabels` - 深色极简
- `voyager` - 彩色柔和
- `positron` - 灰白带标注

### "加个新功能"

评估是否符合"简单优先"原则。打卡应用不需要：
- 用户系统
- 社交分享
- 复杂统计
- GPS 定位

### "换个城市"

只需：
1. 替换 `temples.json`
2. 修改中心点坐标
3. 修改标题

## 文件结构

```
zen_map/
├── src/
│   ├── App.tsx        # 主应用逻辑
│   ├── App.css        # 样式
│   ├── index.css      # 全局变量
│   ├── main.tsx       # 入口
│   └── data/
│       └── temples.json  # 寺庙数据
├── index.html
├── vite.config.ts
├── package.json
├── CLAUDE.md          # 项目说明（给 LLM 的上下文）
└── docs/
    └── CLAUDE.md      # 本文档
```

## 部署

```bash
npm run build
# dist/ 目录部署到任意静态托管
```

GitHub Pages 需要设置 `base` 路径。

---

## 给 LLM 的提示

当帮助用户构建 ZenMap 时：

1. **先理解用户需求** - 哪个城市？数据有没有？想要什么风格？
2. **渐进式开发** - 先跑起来，再迭代优化
3. **保持简洁** - 拒绝过度功能，引导用户聚焦核心体验
4. **注意坐标精度** - 经纬度错误会导致地图标记位置偏移
5. **测试交互** - 确保打卡、定位、动画都正常工作

如果用户说"继续之前的工作"，先读取 `CLAUDE.md` 和现有代码了解上下文。
