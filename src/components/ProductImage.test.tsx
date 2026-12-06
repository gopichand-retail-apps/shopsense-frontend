import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { model, products } from "../../tests/shopper-fixtures";
import { PhotoCredit, ProductImage } from "./ProductImage";

it("uses bundled artwork for previously seeded Unsplash URLs but retains separately configured artwork", () => {
  const legacyUrl = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62";
  const legacy = { ...products[0], imageUrl: legacyUrl, imageAlt: "Old caption" };
  const view = render(<ProductImage model={model} product={legacy} />);
  const displayed = () => new URL((screen.getByRole("img") as HTMLImageElement).src);
  expect(displayed().origin).toBe(window.location.origin);
  expect(displayed().pathname).toBe("/catalog/backpack-green.svg");
  expect(screen.getByRole("img")).toHaveAccessibleName("Illustration of a green daypack");

  view.rerender(<ProductImage model={model} product={{ ...legacy, id: "custom-daypack" }} />);
  expect(screen.getByRole("img")).toHaveAttribute("src", legacyUrl);
  expect(screen.getByRole("img")).toHaveAccessibleName("Old caption");

  view.rerender(<ProductImage model={model} product={{ ...legacy, imageUrl: "/catalog/backpack-navy.svg" }} />);
  expect(displayed().origin).toBe(window.location.origin);
  expect(displayed().pathname).toBe("/catalog/backpack-navy.svg");
});

it("replaces an unavailable product photograph with an accessible state", () => {
  render(<ProductImage model={model} product={products[0]} />);
  fireEvent.error(screen.getByRole("img"));
  expect(screen.getByText(String(model.copy.imageUnavailable))).toBeVisible();
  expect(screen.getByRole("img")).toHaveAccessibleName(products[0].imageAlt);
});

it("credits reviewed reference photography and leaves ordinary product images uncredited", () => {
  const ordinary = render(<PhotoCredit model={model} product={products[0]} />);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  ordinary.unmount();
  const product = {
    ...products[0],
    imageCredit: {
      kind: "style-reference" as const,
      author: "Hanna Pad",
      source: "https://www.pexels.com/photo/a-black-shirt-hanging-on-the-wall-8532616/",
      licenseUrl: "https://www.pexels.com/license/" as const,
    },
  };
  render(
    <>
      <ProductImage model={model} product={product} />
      <PhotoCredit model={model} product={product} />
    </>,
  );
  expect(screen.getByRole("img")).toHaveClass("reference-photo");
  expect(screen.getByRole("link")).toHaveAttribute("href", product.imageCredit.source);
  expect(screen.getByText(String(model.copy.styleReference))).toBeVisible();
});
