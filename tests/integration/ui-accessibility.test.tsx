import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import axe from "axe-core";
import HomePage from "@/app/page";

describe("HomePage Accessibility & UI Integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "ok", mode: "standard" }),
    }) as unknown as typeof fetch;
  });

  it("renders accessible onboarding, keyboard fallback, and passes axe-core scan", async () => {
    const { container } = render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: /ShikshaVoice/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Start Learning/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Navigate to Geometry Lab via keyboard fallback
    const input = screen.getByLabelText(/Type a voice command/i);
    fireEvent.change(input, { target: { value: "Mujhe triangles padhna hai" } });
    fireEvent.submit(input.closest("form")!);

    expect(
      await screen.findByRole("heading", {
        name: /Geometry Lab: Right-Angled Triangle ABC/i,
      })
    ).toBeInTheDocument();

    // Verify SVG has accessible title/description
    expect(
      screen.getByRole("img", { name: /Right-angled triangle ABC/i })
    ).toBeInTheDocument();

    // Continue full blind-student journey: Point B -> Double height -> Confirm -> Undo -> Graph Lab
    const sendCmd = (cmd: string) => {
      fireEvent.change(input, { target: { value: cmd } });
      fireEvent.submit(input.closest("form")!);
    };

    sendCmd("Take me to point B");
    expect((await screen.findAllByText(/coordinates 4 comma 0/i)).length).toBeGreaterThan(0);

    sendCmd("Triangle ki height double karo");
    expect(await screen.findByRole("button", { name: /Yes, Apply/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Yes, Apply/i }));
    expect((await screen.findAllByText(/12 square units/i)).length).toBeGreaterThan(0);

    sendCmd("Undo");
    expect((await screen.findAllByText(/Restored triangle to base 4 units/i)).length).toBeGreaterThan(0);

    sendCmd("Open linear graphs");
    expect(
      await screen.findByRole("heading", { name: /Graph Lab: Linear Relationships/i })
    ).toBeInTheDocument();

    // Open Accessibility modal and close with Escape
    fireEvent.click(screen.getByRole("button", { name: /Accessibility/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Run axe-core accessibility audit
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
