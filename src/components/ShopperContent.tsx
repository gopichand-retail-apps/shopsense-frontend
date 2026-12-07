"use client";

import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { EmptyState, ProductResults } from "@/components/CatalogComponents";
import { CatalogFreshnessNotice, SavedUnavailableNotice } from "@/components/OfferNotices";
import type { ShopperContentProps } from "@/components/ShopperContentTypes";
import { RecommendationSection } from "@/components/ShopperResults";
import { SearchPanel } from "@/components/ShopperSearchPanel";
import { StoreGuide } from "@/components/StoreGuide";
import { copy, type PublicModel } from "@/lib/model";

export type { WorkspaceView } from "@/components/ShopperContentTypes";

export function ShopperContent(props: ShopperContentProps) {
  if (props.activeView === "saved") return <SavedPage {...props} />;
  return <DiscoveryPage {...props} />;
}

function SavedPage({
  model,
  recommendations,
  activeCategory,
  savedIds,
  unavailableSavedIds,
  onRemoveUnavailableSaved,
  compareIds,
  feedbackByProduct,
  onCategoryChange,
  onToggleSaved,
  onToggleCompare,
  onFeedback,
}: ShopperContentProps) {
  return (
    <>
      <div className="page-intro saved-intro">
        <span className="page-overline">{copy(model, "saved")}</span>
        <h1>{copy(model, "savedTitle")}</h1>
        <p>{copy(model, "savedDescription")}</p>
      </div>
      <SavedUnavailableNotice
        model={model}
        count={unavailableSavedIds.filter((id) => savedIds.includes(id)).length}
        onRemove={onRemoveUnavailableSaved}
      />
      <ProductResults
        model={model}
        items={recommendations}
        activeCategory={activeCategory}
        savedIds={savedIds}
        compareIds={compareIds}
        compareDisabled={compareIds.length >= 2}
        showFeedback={false}
        feedbackByProduct={feedbackByProduct}
        onCategory={onCategoryChange}
        onToggleSaved={onToggleSaved}
        onToggleCompare={onToggleCompare}
        onFeedback={onFeedback}
      />
    </>
  );
}

function DiscoveryPage(props: ShopperContentProps) {
  const { model } = props;
  return (
    <>
      {!props.searchResult && (
        <section className="discovery-hero">
          <div className="hero-copy">
            <span className="page-overline">
              <span className="hero-sparkle">
                <Search size={13} aria-hidden="true" />
              </span>
              {copy(model, "eyebrow")}
            </span>
            <h1>
              {copy(model, "headline")
                .split("\n")
                .map((line) => (
                  <span key={line}>{line}</span>
                ))}
            </h1>
            <p>{copy(model, "description")}</p>
          </div>
        </section>
      )}

      <SearchPanel {...props} />
      <StoreGuide model={model} />
      {props.searchState === "idle" && !props.searchResult && <QuickPrompts model={model} onPrompt={props.onPrompt} />}
      {props.searchState === "searching" && <SearchStatus model={model} />}
      {props.searchResult && <RecommendationSection {...props} />}
      {!props.searchResult && props.searchState === "idle" && <CatalogSection {...props} />}
    </>
  );
}

function QuickPrompts({ model, onPrompt }: { model: PublicModel; onPrompt: (prompt: string) => void }) {
  return (
    <section className="quick-prompt-section">
      <div className="quick-prompt-heading">
        <span>{copy(model, "quickFinds")}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </div>
      <div className="quick-prompt-list">
        {model.quickPrompts.map((prompt) => (
          <button key={prompt} type="button" className="quick-prompt" onClick={() => onPrompt(prompt)}>
            <span>{prompt}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}

function SearchStatus({ model }: { model: PublicModel }) {
  return (
    <div className="search-status" role="status" aria-live="polite">
      <span className="loading-orbit" aria-hidden="true" />
      <span>{copy(model, "searching")}</span>
    </div>
  );
}

function CatalogSection(props: ShopperContentProps) {
  const {
    model,
    catalogError,
    catalogLoading,
    recommendations,
    activeCategory,
    savedIds,
    compareIds,
    feedbackByProduct,
    onCategoryChange,
    onToggleSaved,
    onToggleCompare,
    onFeedback,
    onRefreshCatalog,
    catalogFreshness,
  } = props;
  const emptyStore = catalogFreshness?.state === "empty";
  return (
    <section className="catalog-section">
      <div className="catalog-heading-row">
        <div>
          <span className="section-kicker">{copy(model, "catalogSource")}</span>
          <h2>{copy(model, "catalogTitle")}</h2>
          <CatalogFreshnessNotice model={model} freshness={catalogFreshness} />
        </div>
        {props.catalogTotal === null ? null : (
          <span className="result-count">
            {props.catalogTotal} {copy(model, "catalogCount")}
          </span>
        )}
      </div>
      {catalogError && (
        <div className="error-panel" role="alert">
          <p>{catalogError}</p>
          <button className="text-action" type="button" onClick={onRefreshCatalog} disabled={catalogLoading}>
            {copy(model, "retry")}
          </button>
        </div>
      )}
      {catalogLoading && <SearchStatus model={model} />}
      {recommendations.length ? (
        <div className="catalog-results">
          <ProductResults
            model={model}
            items={recommendations}
            activeCategory={activeCategory}
            savedIds={savedIds}
            compareIds={compareIds}
            compareDisabled={compareIds.length >= 2}
            showFeedback={false}
            feedbackByProduct={feedbackByProduct}
            onCategory={onCategoryChange}
            onToggleSaved={onToggleSaved}
            onToggleCompare={onToggleCompare}
            onFeedback={onFeedback}
          />
        </div>
      ) : !catalogLoading && !catalogError ? (
        <EmptyState
          model={model}
          title={copy(model, emptyStore ? "catalogEmptyTitle" : "emptyTitle")}
          description={copy(model, emptyStore ? "catalogEmptyDescription" : "emptyDescription")}
        />
      ) : null}
      {props.hasMoreProducts && (
        <button type="button" className="text-action load-more" onClick={props.onLoadMore} disabled={catalogLoading}>
          {copy(model, "loadMoreProducts")}
        </button>
      )}
    </section>
  );
}
