import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./AppHeader";

describe("AppHeader", () => {
  it("shows the Son Flight logo linking home", () => {
    render(<AppHeader variant="bar" />);
    const link = screen.getByRole("link", { name: "Son Flight" });
    expect(link).toHaveAttribute("href", "/");
    expect(link.querySelector("img")?.getAttribute("src")).toContain("sonflight-logo.png");
  });
});
