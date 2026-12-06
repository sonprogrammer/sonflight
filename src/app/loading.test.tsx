import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Loading from "./loading";

describe("Loading", () => {
  it("announces that the next page is loading", () => {
    render(<Loading />);
    expect(screen.getByRole("status")).toHaveTextContent("불러오는 중이에요");
  });
});
