import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import NotFound from "./not-found";

it("찾을 수 없는 공유 결과에 홈 링크를 보여준다", () => {
  render(<NotFound />);
  expect(screen.getByText("공유된 검색 결과를 찾을 수 없어요.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "여행 검색으로 돌아가기" })).toHaveAttribute("href", "/");
});
