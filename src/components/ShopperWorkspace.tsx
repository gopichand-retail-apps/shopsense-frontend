"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useMemo } from "react";
import { toRecommendation } from "@/components/CatalogComponents";
import type { LocationsStatus } from "@/components/LocationPicker";
import { LocationNamesContext, locationNames } from "@/components/OfferNotices";
import { ShopperContent, type WorkspaceView } from "@/components/ShopperContent";
import { ShopperShell } from "@/components/ShopperShell";
import { WorkspaceDialogs } from "@/components/WorkspaceDialogs";
import { WorkspaceNotice } from "@/components/WorkspaceNotice";
import type { useShopperBootstrap } from "@/hooks/useShopperBootstrap";
import type { useShopperComparison } from "@/hooks/useShopperComparison";
import type { useShopperFeedback } from "@/hooks/useShopperFeedback";
import type { useShopperSearch } from "@/hooks/useShopperSearch";
import { withoutOffer } from "@/lib/api";
import {
  copy,
  type CatalogFreshness,
  type CatalogProduct,
  type PublicModel,
  type SearchResult,
  type StoreLocation,
  type ThemeMode,
} from "@/lib/model";
import type { Dispatch, ReactNode, SetStateAction } from "react";

interface ShopperWorkspaceProps {
  model: PublicModel;
  contentNotice: ReactNode;
  catalogOnly: boolean;
  catalog: CatalogProduct[];
  catalogTotal: number | null;
  catalogFreshness: CatalogFreshness | null;
  referencedProducts: CatalogProduct[];
  setReferencedProducts: Dispatch<SetStateAction<CatalogProduct[]>>;
  hasMoreProducts: boolean;
  onLoadMore: () => void;
  catalogError: string | null;
  catalogLoading: boolean;
  offline: boolean;
  serviceConnected: boolean;
  aiAvailable: boolean;
  theme: ThemeMode;
  setTheme: Dispatch<SetStateAction<ThemeMode>>;
  savedIds: string[];
  setSavedIds: ReturnType<typeof useShopperBootstrap>["setSavedIds"];
  unavailableSavedIds: string[];
  onRemoveUnavailableSaved: () => void;
  locations: StoreLocation[];
  locationsStatus: LocationsStatus;
  locationId: string | null;
  onLocationChange: (locationId: string | null) => void;
  onIncludeUnconfirmed: () => void;
  onOpenComparison: () => void;
  activeView: WorkspaceView;
  setActiveView: Dispatch<SetStateAction<WorkspaceView>>;
  activeCategory: string;
  setActiveCategory: (value: string) => void;
  navigationOpen: boolean;
  setNavigationOpen: Dispatch<SetStateAction<boolean>>;
  notice: string | null;
  setNotice: Dispatch<SetStateAction<string | null>>;
  search: ReturnType<typeof useShopperSearch>;
  comparison: ReturnType<typeof useShopperComparison>;
  feedback: ReturnType<typeof useShopperFeedback>;
  retryCatalog: () => Promise<void>;
}

function hideSearchFreshness(result: SearchResult | null) {
  return result && { ...result, catalog: undefined };
}

export function ShopperWorkspace(props: ShopperWorkspaceProps) {
  const names = useMemo(() => locationNames(props.locations), [props.locations]);
  const { catalogOnly } = props;
  const searchResult = props.search.searchResult;
  const searchItems = searchResult?.results ?? [];
  // Later entries win: refreshed saved/compared snapshots replace older catalog or search copies.
  const knownProducts = [
    ...new Map(
      [...props.catalog, ...searchItems.map((item) => item.product), ...props.referencedProducts].map((product) => [
        product.id,
        product,
      ]),
    ).values(),
  ];
  const savedProducts = knownProducts.filter((product) => props.savedIds.includes(product.id));
  const recommendations =
    props.activeView === "saved"
      ? savedProducts.map(toRecommendation)
      : (props.search.searchResult?.results ?? props.catalog.map(toRecommendation));
  const visibleRecommendations = recommendations.filter(
    (item) => props.activeCategory === "all" || item.product.category === props.activeCategory,
  );
  const comparedProducts = props.comparison.compareIds
    .map((id) => knownProducts.find((product) => product.id === id))
    .filter((product): product is CatalogProduct => product !== undefined);

  function toggleSaved(productId: string) {
    rememberProduct(productId);
    const wasSaved = props.savedIds.includes(productId);
    props.setSavedIds((current) => (wasSaved ? current.filter((id) => id !== productId) : [...current, productId]));
    props.setNotice(copy(props.model, wasSaved ? "removeComplete" : "saveComplete"));
  }

  function rememberProduct(productId: string) {
    const product = knownProducts.find((item) => item.id === productId);
    if (product)
      props.setReferencedProducts((current) => [...current.filter((item) => item.id !== productId), product]);
  }

  return (
    <LocationNamesContext.Provider value={names}>
      <ShopperShell
        model={props.model}
        activeView={props.activeView}
        navigationOpen={props.navigationOpen}
        theme={props.theme}
        serviceConnected={props.serviceConnected}
        modalOpen={props.comparison.comparisonOpen}
        savedCount={props.savedIds.length}
        onViewChange={props.setActiveView}
        onNavigationChange={props.setNavigationOpen}
        onThemeChange={props.setTheme}
      >
        {props.contentNotice}
        {catalogOnly ? (
          <p className="catalog-freshness" role="status">
            {copy(props.model, "catalogWithoutStock")}
          </p>
        ) : null}
        {props.offline ? (
          <div className="network-offline" role="status">
            <WifiOff size={16} aria-hidden="true" />
            <span>{copy(props.model, "offlineNotice")}</span>
            <button type="button" onClick={() => void props.retryCatalog()} disabled={props.catalogLoading}>
              <RefreshCw size={14} aria-hidden="true" />
              {copy(props.model, "retry")}
            </button>
          </div>
        ) : null}
        <ShopperContent
          model={props.model}
          catalogOnly={catalogOnly}
          activeView={props.activeView}
          query={props.search.query}
          aiAvailable={props.aiAvailable}
          filters={props.search.filters}
          onFiltersChange={props.search.setFilters}
          onCancelSearch={props.search.cancelSearch}
          activeQuery={props.search.activeQuery}
          searchState={props.search.searchLoading ? "searching" : props.search.searchResult ? "complete" : "idle"}
          searchError={props.search.searchError}
          searchResult={catalogOnly ? hideSearchFreshness(searchResult) : searchResult}
          catalog={props.catalog}
          catalogTotal={props.catalogTotal}
          catalogFreshness={catalogOnly ? null : props.catalogFreshness}
          hasMoreProducts={props.hasMoreProducts}
          onLoadMore={props.onLoadMore}
          catalogLoading={props.catalogLoading}
          catalogError={props.catalogError}
          activeCategory={props.activeCategory}
          recommendations={
            catalogOnly
              ? visibleRecommendations.map((item) => ({ ...item, product: withoutOffer(item.product) }))
              : visibleRecommendations
          }
          savedIds={props.savedIds}
          unavailableSavedIds={props.unavailableSavedIds}
          onRemoveUnavailableSaved={props.onRemoveUnavailableSaved}
          locations={props.locations}
          locationsStatus={props.locationsStatus}
          locationId={catalogOnly ? null : props.locationId}
          onLocationChange={props.onLocationChange}
          onIncludeUnconfirmed={props.onIncludeUnconfirmed}
          compareIds={props.comparison.compareIds}
          feedbackByProduct={props.feedback.feedbackByProduct}
          onQueryChange={props.search.setQuery}
          onClearQuery={props.search.clearSearch}
          onSubmitSearch={() => void props.search.submitQuery(props.search.query)}
          onPrompt={(prompt) => {
            props.search.setQuery(prompt);
            void props.search.submitQuery(prompt);
          }}
          onCategoryChange={props.setActiveCategory}
          onRefreshCatalog={() => void props.retryCatalog()}
          onToggleSaved={toggleSaved}
          onToggleCompare={(id) => {
            rememberProduct(id);
            props.comparison.toggleComparison(id);
          }}
          onFeedback={(productId, helpful) => void props.feedback.submitFeedback(productId, helpful)}
          onCompareSelected={props.onOpenComparison}
        />
        <WorkspaceNotice notice={props.notice} feedbackError={props.feedback.feedbackError} />
      </ShopperShell>
      <WorkspaceDialogs
        model={props.model}
        theme={props.theme}
        compareIds={props.comparison.compareIds}
        comparedProducts={catalogOnly ? comparedProducts.map(withoutOffer) : comparedProducts}
        comparisonOpen={props.comparison.comparisonOpen}
        onOpenComparison={props.onOpenComparison}
        onCloseComparison={() => props.comparison.setComparisonOpen(false)}
        onClearComparison={() => props.comparison.setCompareIds([])}
      />
    </LocationNamesContext.Provider>
  );
}
