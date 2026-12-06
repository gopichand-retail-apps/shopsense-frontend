import { RefreshCw } from "lucide-react";
import { copy, type PublicModel } from "@/lib/model";

export function ContentModelNotice({
  model,
  retrying,
  retry,
}: {
  model: PublicModel;
  retrying: boolean;
  retry: () => void;
}) {
  return (
    <div className="network-offline">
      <span role="status">{copy(model, "contentModelFallback")}</span>
      <button type="button" onClick={retry} disabled={retrying}>
        <RefreshCw size={14} aria-hidden="true" />
        {copy(model, "contentModelRetry")}
      </button>
    </div>
  );
}
