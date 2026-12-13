import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Clock3, Layers3, Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Bookmark, Category } from '../../types/bookmark';
import { IconRenderer } from '../IconRenderer';
import { HomeBookmarkCard, VIEW_MODE_CONFIG } from './HomeBookmarkCard';
import {
  getCollectionFromSearch,
  writeCollectionToLocation,
} from '../../lib/bookmark-filter';
import '../../styles/ambient-bookmark-stage.css';

export const AMBIENT_SPARSE_BOOKMARK_LIMIT = 12;

export type AmbientCollectionId = 'all' | 'pinned' | 'read-later' | string;

type CardViewMode = 'compact' | 'standard' | 'comfortable';

interface AmbientBookmarkStageProps {
  bookmarks: Bookmark[];
  categories: Category[];
  activeCollection: AmbientCollectionId;
  cardViewMode: CardViewMode;
  isInternal: boolean;
  isLiteMode?: boolean;
  activeTag?: string | null;
  onSelectCollection: (collectionId: AmbientCollectionId) => void;
  onContextMenu: (event: MouseEvent, bookmark: Bookmark) => void;
  onTagSelect: (tag: string) => void;
}

interface CollectionItem {
  id: AmbientCollectionId;
  name: string;
  count: number;
  icon?: string;
  color?: string;
}

export function AmbientBookmarkStage({
  bookmarks,
  categories,
  activeCollection,
  cardViewMode,
  isInternal,
  isLiteMode,
  activeTag,
  onSelectCollection,
  onContextMenu,
  onTagSelect,
}: AmbientBookmarkStageProps) {
  const { t } = useTranslation();
  const tabRefs = useRef(new Map<AmbientCollectionId, HTMLButtonElement>());
  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const collectionStats = useMemo(() => {
    const categoryCounts = new Map<string, number>();
    let pinnedCount = 0;
    let readLaterCount = 0;

    bookmarks.forEach((bookmark) => {
      if (bookmark.isPinned) pinnedCount += 1;
      if (bookmark.isReadLater && !bookmark.isRead) readLaterCount += 1;
      if (bookmark.category) {
        categoryCounts.set(bookmark.category, (categoryCounts.get(bookmark.category) || 0) + 1);
      }
    });

    return { categoryCounts, pinnedCount, readLaterCount };
  }, [bookmarks]);

  const collections = useMemo<CollectionItem[]>(() => {
    const categoryItems = categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        count: collectionStats.categoryCounts.get(category.id) || 0,
        icon: category.icon,
        color: category.color,
      }))
      .filter((category) => category.count > 0);

    return [
      {
        id: 'all',
        name: t('bookmark.all', '全部'),
        count: bookmarks.length,
      },
      ...(collectionStats.pinnedCount > 0
        ? [{ id: 'pinned' as const, name: t('sidebar.pinned', '常用'), count: collectionStats.pinnedCount, icon: 'Pin', color: '#eab308' }]
        : []),
      ...(collectionStats.readLaterCount > 0
        ? [{ id: 'read-later' as const, name: t('readLater.title', '稍后阅读'), count: collectionStats.readLaterCount, icon: 'Clock3', color: '#38bdf8' }]
        : []),
      ...categoryItems,
    ];
  }, [bookmarks.length, categories, collectionStats, t]);

  const collectionIds = useMemo(
    () => new Set(collections.map((collection) => collection.id)),
    [collections],
  );

  const resolvedCollection = collectionIds.has(activeCollection)
    ? activeCollection
    : 'all';

  const displayedBookmarks = useMemo(() => {
    const filtered = resolvedCollection === 'all'
      ? bookmarks
      : resolvedCollection === 'pinned'
        ? bookmarks.filter((bookmark) => bookmark.isPinned)
        : resolvedCollection === 'read-later'
          ? bookmarks.filter((bookmark) => bookmark.isReadLater && !bookmark.isRead)
          : bookmarks.filter((bookmark) => bookmark.category === resolvedCollection);

    return [...filtered].sort((first, second) => {
      if (first.isPinned && !second.isPinned) return -1;
      if (!first.isPinned && second.isPinned) return 1;
      return first.orderIndex - second.orderIndex;
    });
  }, [bookmarks, resolvedCollection]);

  const restoreCollectionFromLocation = useCallback(() => {
    if (typeof window === 'undefined' || activeTag) return;

    const requestedCollection = getCollectionFromSearch(window.location.search);
    const nextCollection = collectionIds.has(requestedCollection)
      ? requestedCollection
      : 'all';

    if (requestedCollection !== nextCollection) {
      writeCollectionToLocation(nextCollection, 'replace');
    }
    if (nextCollection !== activeCollection) {
      onSelectCollection(nextCollection);
    }
  }, [activeCollection, activeTag, collectionIds, onSelectCollection]);

  useEffect(() => {
    restoreCollectionFromLocation();
    window.addEventListener('popstate', restoreCollectionFromLocation);
    return () => window.removeEventListener('popstate', restoreCollectionFromLocation);
  }, [restoreCollectionFromLocation]);

  useEffect(() => {
    if (activeCollection !== resolvedCollection) {
      writeCollectionToLocation(resolvedCollection, 'replace');
    }
  }, [activeCollection, resolvedCollection]);

  const selectCollection = useCallback((collectionId: AmbientCollectionId) => {
    if (collectionId === resolvedCollection && !activeTag) return;
    writeCollectionToLocation(collectionId, 'push');
    onSelectCollection(collectionId);
  }, [activeTag, onSelectCollection, resolvedCollection]);

  const handleCollectionKeyDown = useCallback((
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    const lastIndex = collections.length - 1;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = currentIndex === lastIndex ? 0 : currentIndex + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = currentIndex === 0 ? lastIndex : currentIndex - 1;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = lastIndex;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const nextCollection = collections[nextIndex];
    tabRefs.current.get(nextCollection.id)?.focus();
    selectCollection(nextCollection.id);
  }, [collections, selectCollection]);

  const resultLabel = t(
    'bookmark.collection_result_count',
    `${displayedBookmarks.length} 个书签`,
  );

  return (
    <motion.section
      className="mb-12"
      data-ambient-sparse-stage="true"
      data-pinned-count={collectionStats.pinnedCount}
      data-read-later-count={collectionStats.readLaterCount}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.22, duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="ambient-bookmark-stage__toolbar" aria-label={t('bookmark.category_filter', '分类筛选')}>
        <div className="ambient-bookmark-stage__eyebrow">
          <Layers3 className="h-4 w-4" />
          <span>{activeTag ? `#${activeTag}` : t('bookmark.my_space', '我的空间')}</span>
        </div>

        <div
          className="ambient-bookmark-stage__collections"
          role="tablist"
          aria-label={t('bookmark.category_filter', '分类筛选')}
        >
          {collections.map((collection, index) => {
            const isActive = collection.id === resolvedCollection;
            return (
              <button
                key={collection.id}
                ref={(element) => {
                  if (element) tabRefs.current.set(collection.id, element);
                  else tabRefs.current.delete(collection.id);
                }}
                type="button"
                role="tab"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-controls="ambient-bookmark-collection-panel"
                className={isActive ? 'is-active' : undefined}
                onClick={() => selectCollection(collection.id)}
                onKeyDown={(event) => handleCollectionKeyDown(event, index)}
                style={collection.color ? { '--collection-accent': collection.color } as CSSProperties : undefined}
              >
                {collection.id === 'pinned' ? (
                  <Pin className="h-3.5 w-3.5" />
                ) : collection.id === 'read-later' ? (
                  <Clock3 className="h-3.5 w-3.5" />
                ) : collection.icon ? (
                  <IconRenderer icon={collection.icon} className="h-3.5 w-3.5" />
                ) : null}
                <span>{collection.name}</span>
                <small>{collection.count}</small>
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {resultLabel}
      </p>

      <div
        id="ambient-bookmark-collection-panel"
        role="tabpanel"
        className={VIEW_MODE_CONFIG[cardViewMode].gridClass}
      >
          {displayedBookmarks.map((bookmark, index) => (
            <HomeBookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              category={bookmark.category ? categoryMap.get(bookmark.category) : undefined}
              cardViewMode={cardViewMode}
              index={index}
              isInternal={isInternal}
              isLiteMode={isLiteMode}
              onContextMenu={onContextMenu}
              onTagSelect={onTagSelect}
            />
          ))}
      </div>

      {displayedBookmarks.length === 0 && (
        <div className="ambient-bookmark-stage__empty">
          <span>{t('bookmark.no_collection_items', '这个分类还没有书签')}</span>
          <button type="button" onClick={() => selectCollection('all')}>
            {t('bookmark.show_all', '查看全部')}
          </button>
        </div>
      )}
    </motion.section>
  );
}

export default AmbientBookmarkStage;
