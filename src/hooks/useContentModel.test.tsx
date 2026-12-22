import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { expect, it, vi } from "vitest";
import { bundledModel } from "@/lib/bundled-model";
import { contentFailures, envelope, jsonResponse } from "../../tests/shopper-fixtures";
import { useContentModel } from "./useContentModel";

const freshTitle = "Fresh content title";
const freshEnvelope = { ...envelope, messages: { ...envelope.messages, staffTitle: freshTitle } };

type ModelRequest = () => Response | Promise<Response>;

function stubModelFetch(...requests: ModelRequest[]) {
  const signals: (AbortSignal | undefined)[] = [];
  const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
    signals.push(init?.signal ?? undefined);
    const next = requests[Math.min(signals.length - 1, requests.length - 1)]!;
    return Promise.resolve(next());
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, signals };
}

function deferredResponse() {
  let settle!: (value: Response | PromiseLike<Response>) => void;
  let fail!: (reason: unknown) => void;
  const promise = new Promise<Response>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle, fail };
}

it("loads the live model without the bundle marker", async () => {
  stubModelFetch(() => jsonResponse(freshEnvelope));
  const { result } = renderHook(() => useContentModel());

  expect(result.current.model).toBeNull();
  expect(result.current.fromBundle).toBe(false);
  await waitFor(() => expect(result.current.model).not.toBeNull());
  expect(result.current.model?.copy.staffTitle).toBe(freshTitle);
  expect(result.current.fromBundle).toBe(false);
  expect(result.current.retrying).toBe(false);
});

it.each(contentFailures)("falls back to the bundled model after a $name", async ({ modelResponse }) => {
  stubModelFetch(modelResponse);
  const { result } = renderHook(() => useContentModel());

  await waitFor(() => expect(result.current.model).toBe(bundledModel));
  expect(result.current.fromBundle).toBe(true);
  expect(result.current.retrying).toBe(false);
});

it("keeps the bundle and clears the retrying flag when Retry fails again", async () => {
  const { fetchMock } = stubModelFetch(
    () => new Response("failed", { status: 500 }),
    () => Promise.reject(new TypeError("Failed to fetch")),
  );
  const { result } = renderHook(() => useContentModel());
  await waitFor(() => expect(result.current.fromBundle).toBe(true));

  act(() => result.current.retry());
  expect(result.current.retrying).toBe(true);
  await waitFor(() => expect(result.current.retrying).toBe(false));

  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.current.model).toBe(bundledModel);
  expect(result.current.fromBundle).toBe(true);
});

it("promotes the live model when Retry succeeds", async () => {
  stubModelFetch(
    () => new Response("failed", { status: 500 }),
    () => jsonResponse(freshEnvelope),
  );
  const { result } = renderHook(() => useContentModel());
  await waitFor(() => expect(result.current.fromBundle).toBe(true));

  act(() => result.current.retry());
  await waitFor(() => expect(result.current.fromBundle).toBe(false));

  expect(result.current.model?.copy.staffTitle).toBe(freshTitle);
  expect(result.current.retrying).toBe(false);
});

it("ignores a second Retry while the first request is in flight", async () => {
  const pending = deferredResponse();
  const { fetchMock } = stubModelFetch(
    () => new Response("failed", { status: 500 }),
    () => pending.promise,
  );
  const { result } = renderHook(() => useContentModel());
  await waitFor(() => expect(result.current.fromBundle).toBe(true));

  act(() => result.current.retry());
  act(() => result.current.retry());
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.current.retrying).toBe(true);

  await act(async () => pending.settle(jsonResponse(freshEnvelope)));
  await waitFor(() => expect(result.current.retrying).toBe(false));
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.current.model?.copy.staffTitle).toBe(freshTitle);
});

it("aborts the request and drops a late success after unmount", async () => {
  const pending = deferredResponse();
  const { fetchMock, signals } = stubModelFetch(() => pending.promise);
  const { result, unmount } = renderHook(() => useContentModel());
  expect(fetchMock).toHaveBeenCalledTimes(1);

  unmount();
  expect(signals[0]?.aborted).toBe(true);
  await act(async () => pending.settle(jsonResponse(freshEnvelope)));

  expect(result.current.model).toBeNull();
  expect(result.current.fromBundle).toBe(false);
  expect(result.current.retrying).toBe(false);
});

it("drops a late failure from an aborted request after unmount", async () => {
  const pending = deferredResponse();
  const { signals } = stubModelFetch(() => pending.promise);
  const { result, unmount } = renderHook(() => useContentModel());

  unmount();
  expect(signals[0]?.aborted).toBe(true);
  await act(async () => pending.fail(new DOMException("The operation was aborted.", "AbortError")));

  expect(result.current.model).toBeNull();
  expect(result.current.fromBundle).toBe(false);
});

it("lets only the current request set content when an aborted one fails late", async () => {
  const stale = deferredResponse();
  stubModelFetch(
    () => stale.promise,
    () => jsonResponse(freshEnvelope),
  );
  const { result } = renderHook(() => useContentModel(), { wrapper: StrictMode });
  await waitFor(() => expect(result.current.model?.copy.staffTitle).toBe(freshTitle));

  await act(async () => stale.fail(new TypeError("Failed to fetch")));

  expect(result.current.model?.copy.staffTitle).toBe(freshTitle);
  expect(result.current.fromBundle).toBe(false);
});

it("lets only the current request set content when an aborted one succeeds late", async () => {
  const stale = deferredResponse();
  stubModelFetch(
    () => stale.promise,
    () => new Response("failed", { status: 500 }),
  );
  const { result } = renderHook(() => useContentModel(), { wrapper: StrictMode });
  await waitFor(() => expect(result.current.fromBundle).toBe(true));

  await act(async () => stale.settle(jsonResponse(freshEnvelope)));

  expect(result.current.model).toBe(bundledModel);
  expect(result.current.fromBundle).toBe(true);
});
