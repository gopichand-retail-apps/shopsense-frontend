import type { LocationsStatus } from "@/components/LocationPicker";
import type {
  CatalogFreshness,
  CatalogProduct,
  ProductFilters,
  PublicModel,
  Recommendation,
  SearchResult,
  StoreLocation,
} from "@/lib/model";

export type WorkspaceView = "discover" | "saved";
export type SearchState = "idle" | "searching" | "complete";

export interface ShopperContentProps {
  model: PublicModel;
  catalogOnly: boolean;
  activeView: WorkspaceView;
  query: string;
  aiAvailable: boolean;
  filters: ProductFilters;
  onFiltersChange: (filters: ProductFilters) => void;
  onCancelSearch: () => void;
  activeQuery: string;
  searchState: SearchState;
  searchError: string | null;
  searchResult: SearchResult | null;
  catalog: CatalogProduct[];
  catalogTotal: number | null;
  catalogFreshness: CatalogFreshness | null;
  unavailableSavedIds: string[];
  onRemoveUnavailableSaved: () => void;
  locations: StoreLocation[];
  locationsStatus: LocationsStatus;
  locationId: string | null;
  onLocationChange: (locationId: string | null) => void;
  onIncludeUnconfirmed: () => void;
  hasMoreProducts: boolean;
  onLoadMore: () => void;
  catalogLoading: boolean;
  catalogError: string | null;
  activeCategory: string;
  recommendations: Recommendation[];
  savedIds: string[];
  compareIds: string[];
  feedbackByProduct: Record<string, boolean>;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  onSubmitSearch: () => void;
  onPrompt: (prompt: string) => void;
  onCategoryChange: (category: string) => void;
  onRefreshCatalog: () => void;
  onToggleSaved: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onFeedback: (productId: string, helpful: boolean) => void;
  onCompareSelected: () => void;
}
