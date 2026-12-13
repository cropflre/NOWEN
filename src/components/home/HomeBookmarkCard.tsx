import React from "react";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import type { Bookmark, Category } from "../../types/bookmark";
import { getBookmarkUrl } from "../../hooks/useNetworkEnv";
import { visitsApi } from "../../lib/api";
import { IconRenderer } from "../IconRenderer";
import { SpotlightCard } from "../ui/spotlight-card";
import { SortableCard } from "./SortableCard";

// 标签颜色：基于名称哈希生成柔和的彩色药丸
const TAG_COLORS = [
  { bg: 'rgba(59,130,246,0.12)',  text: 'rgb(96,165,250)',  border: 'rgba(59,130,246,0.25)' },
  { bg: 'rgba(16,185,129,0.12)',  text: 'rgb(52,211,153)',  border: 'rgba(16,185,129,0.25)' },
  { bg: 'rgba(245,158,11,0.12)',  text: 'rgb(251,191,36)',  border: 'rgba(245,158,11,0.25)' },
  { bg: 'rgba(239,68,68,0.12)',   text: 'rgb(248,113,113)', border: 'rgba(239,68,68,0.25)' },
  { bg: 'rgba(139,92,246,0.12)',  text: 'rgb(167,139,250)', border: 'rgba(139,92,246,0.25)' },
  { bg: 'rgba(236,72,153,0.12)',  text: 'rgb(244,114,182)', border: 'rgba(236,72,153,0.25)' },
  { bg: 'rgba(6,182,212,0.12)',   text: 'rgb(34,211,238)',  border: 'rgba(6,182,212,0.25)' },
  { bg: 'rgba(132,204,22,0.12)',  text: 'rgb(163,230,53)',  border: 'rgba(132,204,22,0.25)' },
]
function getTagColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length]
}

// ========== 分类区书签卡片（React.memo 优化） ==========
const MAX_ANIMATED_INDEX = 12;

export const HomeBookmarkCard = React.memo(function HomeBookmarkCard({
  bookmark,
  index,
  category,
  isLiteMode,
  isInternal,
  lightweight = false,
  sortable = false,
  cardViewMode = 'standard',
  onContextMenu,
  onTagSelect,
}: {
  bookmark: Bookmark;
  index: number;
  category?: Category;
  isLiteMode: boolean | undefined;
  isInternal: boolean;
  lightweight?: boolean;
  sortable?: boolean;
  cardViewMode?: 'compact' | 'standard' | 'comfortable';
  onContextMenu: (e: React.MouseEvent, bookmark: Bookmark) => void;
  onTagSelect: (tag: string) => void;
}) {
  const animDelay = index < MAX_ANIMATED_INDEX ? index * 0.04 : 0;
  const isCompact = cardViewMode === 'compact';

  const hostname = (() => {
    try { return new URL(bookmark.url).hostname.replace(/^www\./, ''); }
    catch { return bookmark.url; }
  })();
  const card = (
    <SpotlightCard
      className="h-full cursor-pointer"
      ariaLabel={`${bookmark.title} · ${hostname}`}
      size={isCompact ? 'sm' : 'md'}
      spotlightColor={isLiteMode ? "transparent" : `${category?.color || '#667eea'}20`}
      lightweight={lightweight}
      onClick={() => { visitsApi.track(bookmark.id).catch(console.error); window.open(getBookmarkUrl(bookmark, isInternal), "_blank", "noopener,noreferrer") }}
      onContextMenu={(e) => onContextMenu(e, bookmark)}
    >
      <div className={`relative flex ${isCompact ? 'flex-row items-center gap-3' : 'flex-col'} h-full`}>
        {bookmark.visibility === 'private' && (
          <div
            className="absolute top-0 right-0 z-10 transition-transform duration-200 hover:scale-110"
            title="私人书签"
          >
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center"
              style={{
                background: 'var(--private-badge-bg, rgba(245, 158, 11, 0.15))',
                border: '1px solid var(--private-badge-border, rgba(245, 158, 11, 0.3))',
              }}
            >
              <Lock className="w-2.5 h-2.5" style={{ color: 'var(--private-badge-icon, rgb(217, 119, 6))' }} />
            </div>
          </div>
        )}
        <div
          className={`${isCompact ? 'w-8 h-8' : 'w-10 h-10'} rounded-xl flex items-center justify-center ${isCompact ? '' : 'mb-4'} flex-shrink-0`}
          style={{ background: "var(--color-bg-tertiary)" }}
        >
          <BookmarkIcon key={JSON.stringify([bookmark.iconUrl, bookmark.favicon, bookmark.icon])}
            bookmark={bookmark} compact={isCompact} />
        </div>
        <div className={`${isCompact ? 'flex-1 min-w-0' : ''}`}>
          <h3 className={`font-medium line-clamp-1 ${isCompact ? 'text-sm' : 'mb-1'}`} style={{ color: "var(--color-text-primary)" }}>
            {bookmark.title}
          </h3>
          {!isCompact && (
            <p className="text-sm line-clamp-2 flex-1" style={{ color: "var(--color-text-muted)" }}>
              {bookmark.description || hostname}
            </p>
          )}
          {isCompact && (
            <p className="text-xs line-clamp-1" style={{ color: "var(--color-text-muted)" }}>
              {bookmark.description || hostname}
            </p>
          )}
        </div>
        {!isCompact && bookmark.tags && bookmark.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {bookmark.tags.slice(0, 3).map(tag => {
              const color = getTagColor(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  className="px-1.5 py-0.5 rounded-md text-[10px] leading-tight font-medium truncate max-w-[80px] transition-transform hover:scale-105 active:scale-95"
                  style={{
                    background: color.bg,
                    color: color.text,
                    border: `1px solid ${color.border}`,
                  }}
                  title={tag}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onTagSelect(tag);
                  }}
                >
                  #{tag}
                </button>
              )
            })}
            {bookmark.tags.length > 3 && (
              <span
                className="px-1.5 py-0.5 rounded-md text-[10px] leading-tight font-medium"
                style={{
                  color: 'var(--color-text-muted)',
                  background: 'var(--color-bg-tertiary)',
                }}
              >
                +{bookmark.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </SpotlightCard>
  );

  const content = lightweight ? card : (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: isLiteMode ? 5 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: animDelay, duration: 0.25 }}
    >
      {card}
    </motion.div>
  );
  return sortable ? <SortableCard id={bookmark.id}>{content}</SortableCard> : content;
});

function BookmarkIcon({ bookmark, compact }: { bookmark: Bookmark; compact: boolean }) {
  const [src, setSrc] = React.useState(bookmark.iconUrl || bookmark.favicon);
  const size = compact ? 'w-4 h-4' : 'w-5 h-5';
  if (bookmark.icon && !bookmark.iconUrl) {
    return <IconRenderer icon={bookmark.icon} className={size} style={{ color: 'var(--color-primary)' }} />;
  }
  if (src) {
    return (
      <img src={src} alt="" className={`${size} object-contain`} loading="lazy"
        onError={() => setSrc(src === bookmark.favicon ? undefined : bookmark.favicon)} />
    );
  }
  return (
    <span aria-hidden="true" className="font-semibold text-[var(--color-primary)]">
      {Array.from(bookmark.title.trim() || bookmark.url)[0]?.toUpperCase() || '↗'}
    </span>
  );
}

// ========== 视图模式配置 ==========
export const VIEW_MODE_CONFIG = {
  compact: {
    gridClass: 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3',
  },
  standard: {
    gridClass: 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4',
  },
  comfortable: {
    gridClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5',
  },
} as const;
