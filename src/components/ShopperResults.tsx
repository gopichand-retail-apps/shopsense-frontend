"use client";

import { GitCompareArrows } from "lucide-react";
import { CategoryFilters, EmptyState } from "@/components/CatalogComponents";
import { CatalogFreshnessNotice, useLocationName } from "@/components/OfferNotices";
import { ProductCard } from "@/components/ProductCard";
import { SearchAssistanceStatus } from "@/components/SearchAssistance";
import type { ShopperContentProps } from "@/components/ShopperContentTypes";
import { copy, copyWith, type CatalogFreshness, type PublicModel } from "@/lib/model";

export function RecommendationSection({
  model,
  searchResult,
  activeQuery,
  recommendations,
  activeCategory,
  savedIds,
  compareIds,
  feedbackByProduct,
  onCategoryChange,
  onToggleSaved,
  onToggleCompare,
  onFeedback,
  onCompareSelected,
  onClearQuery,
  filters,
  locationId,
  onIncludeUnconfirmed,
}: ShopperContentProps) {
  if (!searchResult) return null;
  return (
    <section className="results-section" aria-labelledby="results-heading">
      <div className="results-heading-row">
        <div>
          <span className="section-kicker">
            {copy(model, "queryLabel")}: “{activeQuery}”
          </span>
          <h2 id="results-heading">{copy(model, "resultsTitle")}</h2>
          <p className="results-summary">{searchResult.summary}</p>
          <SearchAssistanceStatus model={model} result={searchResult} />
          <CatalogFreshnessNotice model={model} freshness={searchResult.catalog} />
        </div>
        <div className="results-tools">
          <span className="result-count">
            {copy(model, "recommendationCount")
              .replace("{shown}", String(recommendations.length))
              .replace("{total}", String(searchResult.totalMatches ?? searchResult.resultCount))}
          </span>
          {searchResult.resultCount > 0 && (
            <button type="button" className="text-action" onClick={onClearQuery}>
              {copy(model, "backToDiscover")}
            </button>
          )}
          <button type="button" className="compare-launch" disabled={!compareIds.length} onClick={onCompareSelected}>
            <GitCompareArrows size={15} aria-hidden="true" />
            {copy(model, "compareSelected")}
            {compareIds.length ? ` · ${compareIds.length}` : ""}
          </button>
        </div>
      </div>
      <CategoryFilters model={model} activeCategory={activeCategory} onCategory={onCategoryChange} />
      {recommendations.length ? (
        <div className="product-grid">
          {recommendations.map((item) => (
            <ProductCard
              key={item.product.id}
              model={model}
              recommendation={item}
              saved={savedIds.includes(item.product.id)}
              compared={compareIds.includes(item.product.id)}
              compareDisabled={compareIds.length >= 2}
              showFeedback
              feedbackChoice={feedbackByProduct[item.product.id]}
              onToggleSaved={onToggleSaved}
              onToggleCompare={onToggleCompare}
              onFeedback={onFeedback}
            />
          ))}
        </div>
      ) : (
        <SearchEmptyState
          model={model}
          catalogState={searchResult.catalog?.state}
          inStockOnly={Boolean(filters.availableOnly && locationId)}
          locationId={locationId}
          onClearQuery={onClearQuery}
          onIncludeUnconfirmed={onIncludeUnconfirmed}
        />
      )}
    </section>
  );
}

// An empty store, a store with nothing confirmed in stock, and an ordinary miss are different answers.
function SearchEmptyState({
  model,
  catalogState,
  inStockOnly,
  locationId,
  onClearQuery,
  onIncludeUnconfirmed,
}: {
  model: PublicModel;
  catalogState: CatalogFreshness["state"] | undefined;
  inStockOnly: boolean;
  locationId: string | null;
  onClearQuery: () => void;
  onIncludeUnconfirmed: () => void;
}) {
  const store = useLocationName(locationId);
  if (catalogState === "empty") {
    return (
      <EmptyState
        model={model}
        title={copy(model, "catalogEmptyTitle")}
        description={copy(model, "catalogEmptyDescription")}
        onBack={onClearQuery}
      />
    );
  }
  if (inStockOnly) {
    return (
      <EmptyState
        model={model}
        title={copy(model, "noMatchesTitle")}
        description={copyWith(model, "noMatchesInStockDescription", { store })}
        onBack={onClearQuery}
        action={{ label: copy(model, "includeUnconfirmed"), onClick: onIncludeUnconfirmed }}
      />
    );
  }
  return (
    <EmptyState
      model={model}
      title={copy(model, "noMatchesTitle")}
      description={copy(model, "noMatchesDescription")}
      onBack={onClearQuery}
    />
  );
}
