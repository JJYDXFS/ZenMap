import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import templesData from './data/temples.json'
import './App.css'

interface Temple {
  id: string
  name: string
  type: 'temple' | 'taoist' | 'shrine' | 'other'
  address: string
  lat: number
  lng: number
  mapX: number
  mapY: number
  hours?: string
  ticket?: number
  note?: string
}

const temples = templesData as Temple[]

const STORAGE_KEY = 'zenmap_visited'

// 杭州中心点
const HANGZHOU_CENTER: [number, number] = [30.27, 120.15]

// 获取类型对应的颜色（实际 hex 值，用于 SVG）
const getTypeColorHex = (type: string) => {
  switch (type) {
    case 'temple': return '#d4a574'
    case 'taoist': return '#8b9dc3'
    case 'shrine': return '#c9958c'
    default: return '#8bc9a0'
  }
}

const getTypeColor = (type: string) => {
  switch (type) {
    case 'temple': return 'var(--color-temple)'
    case 'taoist': return 'var(--color-taoist)'
    case 'shrine': return 'var(--color-shrine)'
    default: return 'var(--color-other)'
  }
}

// 创建小房子 SVG 图标
const createHouseIcon = (type: string, isVisited: boolean) => {
  const color = getTypeColorHex(type)
  const opacity = isVisited ? 0.5 : 1
  const svg = `
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="opacity:${opacity}">
      <path d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9.55228 21 10 20.5523 10 20V16C10 15.4477 10.4477 15 11 15H13C13.5523 15 14 15.4477 14 16V20C14 20.5523 14.4477 21 15 21M9 21H15" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `
  return L.divIcon({
    html: svg,
    className: 'temple-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

// 创建幸运小房子图标（带光晕动画）
const createLuckyHouseIcon = (type: string) => {
  const color = getTypeColorHex(type)
  const svg = `
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="lucky-house">
      <defs>
        <filter id="glow-${type}">
          <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <path d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9.55228 21 10 20.5523 10 20V16C10 15.4477 10.4477 15 11 15H13C13.5523 15 14 15.4477 14 16V20C14 20.5523 14.4477 21 15 21M9 21H15" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow-${type})"/>
    </svg>
  `
  return L.divIcon({
    html: svg,
    className: 'temple-marker lucky',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

const getTypeName = (type: string) => {
  switch (type) {
    case 'temple': return '佛教'
    case 'taoist': return '道教'
    case 'shrine': return '祠堂'
    default: return '其他'
  }
}

// 地图控制器组件
function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.8 })
  }, [center, zoom, map])
  return null
}

// 地图内部组件 - 处理卡片位置
function MapInternals({
  focusedTemple,
  onCardPosition
}: {
  focusedTemple: Temple | null
  onCardPosition: (pos: { x: number; y: number } | null) => void
}) {
  const map = useMap()

  useEffect(() => {
    if (!focusedTemple) {
      onCardPosition(null)
      return
    }

    const updatePosition = () => {
      const point = map.latLngToContainerPoint([focusedTemple.lat, focusedTemple.lng])
      onCardPosition({ x: point.x, y: point.y })
    }

    updatePosition()
    map.on('move', updatePosition)
    map.on('zoom', updatePosition)

    return () => {
      map.off('move', updatePosition)
      map.off('zoom', updatePosition)
    }
  }, [map, focusedTemple, onCardPosition])

  return null
}

function App() {
  const [visited, setVisited] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  })
  const [selected, setSelected] = useState<Temple | null>(null)
  const [focusedTemple, setFocusedTemple] = useState<Temple | null>(null)
  const [cardPosition, setCardPosition] = useState<{ x: number; y: number } | null>(null)
  const [expandedType, setExpandedType] = useState<string | null>(null)
  const [luckyTemple, setLuckyTemple] = useState<Temple | null>(null)
  const [mapCenter, setMapCenter] = useState<[number, number]>(HANGZHOU_CENTER)
  const [mapZoom, setMapZoom] = useState(12)
  const [showMerit, setShowMerit] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visited))
  }, [visited])

  const pickLucky = () => {
    const unvisited = temples.filter(t => !visited.includes(t.id))
    const pool = unvisited.length > 0 ? unvisited : temples
    const random = pool[Math.floor(Math.random() * pool.length)]
    setLuckyTemple(random)
    setMapCenter([random.lat, random.lng])
    setMapZoom(14)
  }

  const toggleVisited = (id: string) => {
    const isNowVisited = !visited.includes(id)
    setVisited(prev =>
      prev.includes(id)
        ? prev.filter(v => v !== id)
        : [...prev, id]
    )
    // 打卡时显示功德+1动画
    if (isNowVisited) {
      setShowMerit(true)
      setTimeout(() => setShowMerit(false), 1200)
    }
  }

  const focusTemple = (temple: Temple) => {
    setFocusedTemple(temple)
    setMapCenter([temple.lat, temple.lng])
    setMapZoom(14)
    // 3秒后清除波纹效果
    setTimeout(() => setFocusedTemple(null), 3000)
  }

  const stats = {
    total: temples.length,
    visited: visited.length,
    byType: {
      temple: { total: temples.filter(t => t.type === 'temple').length, visited: visited.filter(id => temples.find(t => t.id === id)?.type === 'temple').length },
      taoist: { total: temples.filter(t => t.type === 'taoist').length, visited: visited.filter(id => temples.find(t => t.id === id)?.type === 'taoist').length },
      shrine: { total: temples.filter(t => t.type === 'shrine').length, visited: visited.filter(id => temples.find(t => t.id === id)?.type === 'shrine').length },
      other: { total: temples.filter(t => t.type === 'other').length, visited: visited.filter(id => temples.find(t => t.id === id)?.type === 'other').length },
    }
  }

  const types = ['temple', 'taoist', 'shrine', 'other'] as const

  return (
    <div className="app">
      <header className="header">
        <h1>禅意地图·杭州</h1>
        <div className="header-stats">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(stats.visited / stats.total) * 100}%` }} />
          </div>
          <p>{stats.visited} / {stats.total}</p>
          <button className="btn-reset" onClick={() => setVisited([])} title="重置打卡记录">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
          </button>
        </div>
      </header>

      <div className="main">
        <aside className="sidebar">
          <div className="lucky-card">
            <h2>✨ 今日小确幸</h2>
            {luckyTemple ? (
              <div className="lucky-result" onClick={() => focusTemple(luckyTemple)}>
                <span className="legend-dot" style={{ background: getTypeColorHex(luckyTemple.type) }} />
                <span className="name">{luckyTemple.name}</span>
              </div>
            ) : (
              <p className="lucky-hint">让缘分指引你今日的去处</p>
            )}
            <button className="btn-lucky" onClick={pickLucky}>
              {luckyTemple ? '换一个' : '随机推荐'}
            </button>
          </div>

          <div className="accordion">
            {types.map(type => (
              <div key={type} className="accordion-item">
                <div
                  className={`accordion-header ${expandedType === type ? 'expanded' : ''}`}
                  onClick={() => setExpandedType(expandedType === type ? null : type)}
                >
                  <span className="accordion-title">
                    <span className="legend-dot" style={{ background: getTypeColor(type) }} />
                    {getTypeName(type)}
                  </span>
                  <span className="accordion-count">
                    {stats.byType[type].visited}/{stats.byType[type].total}
                  </span>
                  <span className="accordion-arrow">{expandedType === type ? '−' : '+'}</span>
                </div>
                {expandedType === type && (
                  <ul className="accordion-content">
                    {temples.filter(t => t.type === type).map(temple => (
                      <li
                        key={temple.id}
                        className={`temple-item ${visited.includes(temple.id) ? 'visited' : ''}`}
                        onClick={() => focusTemple(temple)}
                      >
                        <span className="legend-dot" style={{ background: getTypeColorHex(temple.type) }} />
                        <span className="name">{temple.name}</span>
                        {visited.includes(temple.id) && <span className="check">✓</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {/* 底部版权 */}
          <div className="sidebar-footer">
            <span>© 2026 JJYDXFS</span>
            <span className="footer-separator">·</span>
            <span>Claude Code & Pony Alpha</span>
            <a
              className="github-icon"
              href="https://github.com/JJYDXFS/ZenMap"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
            </a>
          </div>
        </aside>

        <div className="map-container">
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            className="leaflet-map"
          >
            <MapController center={mapCenter} zoom={mapZoom} />
            <MapInternals focusedTemple={focusedTemple} onCardPosition={setCardPosition} />
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
            />
            {temples.map(temple => (
              <Marker
                key={temple.id}
                position={[temple.lat, temple.lng]}
                icon={luckyTemple?.id === temple.id
                  ? createLuckyHouseIcon(temple.type)
                  : createHouseIcon(temple.type, visited.includes(temple.id))
                }
                eventHandlers={{
                  click: () => setSelected(temple),
                }}
              />
            ))}
          </MapContainer>

          {/* 聚焦卡片 - 跟随地图上的点 */}
          {focusedTemple && cardPosition && (
            <div
              className="focus-card-floating"
              style={{
                left: cardPosition.x,
                top: cardPosition.y - 20,
              }}
            >
              <div className="focus-card-content">
                <button className="focus-card-close" onClick={() => setFocusedTemple(null)}>×</button>
                <div className="focus-card-header">
                  <span className="legend-dot" style={{ background: getTypeColorHex(focusedTemple.type) }} />
                  <span className="focus-card-name">{focusedTemple.name}</span>
                </div>
                <p className="focus-card-address">{focusedTemple.address}</p>
                {focusedTemple.ticket && <p className="focus-card-ticket">门票 {focusedTemple.ticket} 元</p>}
                <button
                  className={`focus-card-btn ${visited.includes(focusedTemple.id) ? 'visited' : ''}`}
                  onClick={() => toggleVisited(focusedTemple.id)}
                >
                  {visited.includes(focusedTemple.id) ? '已打卡 ✓' : '打卡'}
                </button>
              </div>
              <div className="focus-card-arrow" />
            </div>
          )}
        </div>
      </div>

      {/* 详情弹窗 - 只在点击地图图标时显示 */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>
              <span className="legend-dot" style={{ background: getTypeColorHex(selected.type), marginRight: 8 }} />
              {selected.name}
            </h2>
            <p><strong>地址:</strong> {selected.address}</p>
            {selected.hours && <p><strong>开放时间:</strong> {selected.hours}</p>}
            {selected.ticket && <p><strong>门票:</strong> {selected.ticket}元</p>}
            {selected.note && <p><strong>备注:</strong> {selected.note}</p>}
            <button
              className={`btn ${visited.includes(selected.id) ? 'btn-visited' : ''}`}
              onClick={() => toggleVisited(selected.id)}
            >
              {visited.includes(selected.id) ? '已打卡 ✓' : '打卡'}
            </button>
            <button className="btn btn-close" onClick={() => setSelected(null)}>关闭</button>
          </div>
        </div>
      )}

      {/* 功德+1 动画 */}
      {showMerit && <div className="merit-toast">功德+1 ✨</div>}
    </div>
  )
}

export default App
