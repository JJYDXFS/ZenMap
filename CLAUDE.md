# 禅意地图 (ZenMap)

## 项目概述
一个像素风的杭州寺庙道观打卡应用，用户可以在地图上标记已访问的地点。

## 技术栈
- React + TypeScript
- Vite
- 纯 CSS（像素风格）
- SVG 矢量地图

## 数据格式
data/temples.json 包含所有打卡点：
```json
{
  "id": "lingyin",
  "name": "灵隐寺",
  "type": "temple",
  "lat": 30.2397,
  "lng": 120.0998,
  "address": "西湖区灵隐路法云弄1号",
  "hours": "07:00-18:00",
  "ticket": 75
}
```

- `type`: `temple`（佛教）| `taoist`（道教）| `shrine`（祠堂）| `other`（其他）

## 设计规范
- 像素风格地图（SVG 矢量绘制）
- 图标：先用 emoji/简单图形，后续可替换像素素材
- 打卡：点击即标记，无需 GPS
- 数据存储：localStorage
- 仅个人使用，无社交功能

## 开发原则
- 简单优先，不过度工程化
- 单用户场景，无需后端
