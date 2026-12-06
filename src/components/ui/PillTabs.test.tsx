import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { PillTabs } from "./PillTabs";

const tabs = [{ key: "a", label: "가" }, { key: "b", label: "나" }, { key: "c", label: "다" }];

function Harness() {
  const [selected, setSelected] = useState("a");
  return <PillTabs label="종류" idBase="t" tabs={tabs} selected={selected} onSelect={setSelected} />;
}

afterEach(cleanup);

describe("PillTabs", () => {
  it("탭 목록을 패널과 연결하고 누르면 선택한다", () => {
    render(<Harness />);
    expect(screen.getByRole("tablist", { name: "종류" })).toBeInTheDocument();
    const tab = screen.getByRole("tab", { name: "나" });
    expect(tab).toHaveAttribute("id", "t-b-tab");
    expect(tab).toHaveAttribute("aria-controls", "t-b-panel");
    fireEvent.click(tab);
    expect(tab).toHaveAttribute("aria-selected", "true");
  });

  it("방향키·Home·End로 옮기고 선택한 탭에만 Tab 키가 멈춘다", () => {
    render(<Harness />);
    const [a, b, c] = screen.getAllByRole("tab");
    expect([a, b, c].map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    fireEvent.keyDown(a, { key: "ArrowRight" });
    expect(b).toHaveAttribute("aria-selected", "true");
    expect(b).toHaveFocus();
    expect([a, b, c].map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(b, { key: "End" });
    expect(c).toHaveFocus();
    fireEvent.keyDown(c, { key: "ArrowRight" });
    expect(a).toHaveFocus();
    fireEvent.keyDown(a, { key: "ArrowLeft" });
    expect(c).toHaveFocus();
    fireEvent.keyDown(c, { key: "Home" });
    expect(a).toHaveAttribute("aria-selected", "true");
  });
});
