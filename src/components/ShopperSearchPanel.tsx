"use client";

import { ArrowRight, Search, X } from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";
import { SearchAssistance } from "@/components/SearchAssistance";
import { SearchFilters } from "@/components/SearchFilters";
import type { ShopperContentProps } from "@/components/ShopperContentTypes";
import { VoiceInput } from "@/components/VoiceInput";
import { copy } from "@/lib/model";

export function SearchPanel({
  model,
  catalogOnly,
  query,
  searchState,
  searchError,
  onQueryChange,
  onClearQuery,
  onSubmitSearch,
  aiAvailable,
  filters,
  onFiltersChange,
  onCancelSearch,
  locations,
  locationsStatus,
  locationId,
  onLocationChange,
}: ShopperContentProps) {
  return (
    <section className="search-panel" aria-label={copy(model, "searchLabel")}>
      {catalogOnly ? null : (
        <LocationPicker
          model={model}
          locations={locations}
          status={locationsStatus}
          locationId={locationId}
          onChange={onLocationChange}
        />
      )}
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmitSearch();
        }}
      >
        <label htmlFor="shop-query">{copy(model, "searchLabel")}</label>
        <div className="search-input-row">
          <Search size={19} aria-hidden="true" />
          <input
            id="shop-query"
            type="search"
            aria-describedby="search-guidance"
            value={query}
            maxLength={model.search.maximumQueryCharacters}
            placeholder={copy(model, "searchPlaceholder")}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          {query && (
            <button
              className="clear-query"
              type="button"
              aria-label={copy(model, "clearSearch")}
              onClick={onClearQuery}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
          <VoiceInput model={model} onTranscript={onQueryChange} />
          <button className="search-submit" type="submit" disabled={searchState === "searching"}>
            {searchState === "searching" ? copy(model, "searching") : copy(model, "searchAction")}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          {searchState === "searching" && (
            <button type="button" className="text-action" onClick={onCancelSearch}>
              {copy(model, "cancelSearch")}
            </button>
          )}
        </div>
        <div className="search-footer">
          <span id="search-guidance">{copy(model, "searchGuidance")}</span>
          <span>
            {query.length}/{model.search.maximumQueryCharacters}
          </span>
        </div>
        <SearchFilters
          model={model}
          filters={filters}
          showStockFilter={!catalogOnly}
          locationSelected={Boolean(locationId)}
          onChange={onFiltersChange}
        />
      </form>
      <SearchAssistance model={model} available={aiAvailable} />
      {searchError && (
        <p className="inline-error" role="alert">
          {searchError}
        </p>
      )}
    </section>
  );
}
