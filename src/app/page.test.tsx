import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home", () => {
  it("여행 검색 제목을 표시한다", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { name: "여행 검색", level: 1 })).toBeInTheDocument();
  });
});
