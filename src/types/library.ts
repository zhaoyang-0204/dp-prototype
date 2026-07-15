export type {
  CreateLibraryCollectionRequest,
  LibraryCollection,
  LibraryFileCondition,
  LibraryFileNextAction,
  LibraryFileProcessingMethod,
  LibraryFileProcessingStatus,
  LibraryItemFile,
  LibraryItemStatus,
  LibraryItemType,
  LibraryScope,
  LibraryVisibility
} from "@ai4humanities/shared";

import type { LibraryItem as SharedLibraryItem } from "@ai4humanities/shared";

export type LibraryIcon =
  | "archive"
  | "arrow-left"
  | "book-open"
  | "building"
  | "clock"
  | "database"
  | "file-plus"
  | "folder-open"
  | "heart"
  | "inbox"
  | "layers"
  | "library"
  | "list-checks"
  | "share"
  | "review"
  | "star"
  | "upload"
  | "warning";

export interface LibrarySidebarLink {
  key: string;
  label: string;
  description?: string;
  icon: LibraryIcon;
  routeName: string;
  routeQuery?: Record<string, string>;
  count?: number;
}

export type LibraryItem = Omit<SharedLibraryItem, "ownerUserId"> & {
  ownerUserId?: string;
};

/**
 * 命中 → 全书原位:where the full-book reader (DocumentBrowseDrawer) should
 * land and what to highlight, resolved from a retrieval hit by the BFF's
 * `GET /api/exploration/sources/:itemId/locate` endpoint.
 */
export interface BrowseTarget {
  fileId: string;
  /** Structure leaf node to anchor at; null → anchor by `text` matching. */
  nodeId: string | null;
  /** The hit chunk's exact text — substring anchoring + highlight. */
  text: string;
  /** Chunk offsets into the embedded text (flat-text fallback highlight). */
  startChar: number;
  endChar: number;
}
