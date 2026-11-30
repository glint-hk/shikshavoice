import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import axe from "axe-core";
import HomePage from "@/app/page";

describe("HomePage: voice-first UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "ok", mode: "standard" }),
    }) as unknown as typeof fetch;
  });

  it("opens on one big Start button and starts by Space bar", async () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /ShikshaVoice/i })).toBeInTheDocument();
    const talk = screen.getByRole("button", { name: /^Start/i });
    expect(talk).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/press the big button or the Space bar/i);

    // Space anywhere on the page starts the conversation (no aiming needed)
    act(() => {
      fireEvent.keyDown(document.body, { code: "Space", key: " " });
    });
    expect((await screen.findAllByText(/Say triangles or graphs to begin/i)).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Tap to talk/i })).toBeInTheDocument();
  });

  it("keeps the full blind-student journey working through the typing tools", async () => {
    const { container } = render(<HomePage />);

    const input = await screen.findByLabelText(/Type a command instead of speaking/i);
    const sendCmd = (cmd: string) => {
      fireEvent.change(input, { target: { value: cmd } });
      fireEvent.submit(input.closest("form")!);
    };

    sendCmd("Mujhe triangles padhna hai");
    expect(
      await screen.findByRole("heading", { name: /Geometry Lab: Right-Angled Triangle ABC/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Right-angled triangle ABC/i })).toBeInTheDocument();

    sendCmd("Take me to point B");
    expect((await screen.findAllByText(/coordinates 4 comma 0/i)).length).toBeGreaterThan(0);
    // Captions show what the student said
    expect(screen.getByText(/You said:/i)).toBeInTheDocument();

    sendCmd("Triangle ki height double karo");
    fireEvent.click(await screen.findByRole("button", { name: /Yes, apply/i }));
    expect((await screen.findAllByText(/12 square units/i)).length).toBeGreaterThan(0);

    sendCmd("Undo");
    expect((await screen.findAllByText(/Restored triangle to base 4 units/i)).length).toBeGreaterThan(0);

    sendCmd("Open linear graphs");
    expect(
      await screen.findByRole("heading", { name: /Graph Lab: Linear Relationships/i })
    ).toBeInTheDocument();

    // Settings dialog opens and closes with Escape
    fireEvent.click(screen.getByRole("button", { name: /Accessibility settings/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("offers hands-free mode in settings, on by default", async () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: /Accessibility settings/i }));
    const toggle = await screen.findByRole("checkbox", { name: /Hands-free/i });
    expect(toggle).toBeChecked();
  });

  it("hands-free: listens again after speaking, not after typing, and stops on silence", async () => {
    // A fake browser microphone that records every start()
    const instances: Array<{ onstart?: () => void; onerror?: (e: { error: string }) => void; onend?: () => void }> = [];
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onstart?: () => void;
      onresult?: unknown;
      onerror?: (e: { error: string }) => void;
      onend?: () => void;
      constructor() {
        instances.push(this);
      }
      start() {
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = FakeRecognition;

    try {
      render(<HomePage />);
      fireEvent.click(screen.getByRole("button", { name: /^Start/i }));

      // Welcome is "spoken" (no TTS in jsdom, so it ends at once), then the mic opens by itself
      await waitFor(() => expect(instances.length).toBe(1));
      expect(await screen.findByRole("button", { name: /Listening/i })).toBeInTheDocument();

      // The student stays silent: the app says so out loud and does NOT re-open the mic
      act(() => {
        instances[0].onerror?.({ error: "no-speech" });
        instances[0].onend?.();
      });
      expect((await screen.findAllByText(/I.m here when you.re ready/i)).length).toBeGreaterThan(0);
      await new Promise((r) => setTimeout(r, 600));
      expect(instances.length).toBe(1);

      // Typing a command never opens the mic afterwards
      const input = screen.getByLabelText(/Type a command instead of speaking/i);
      fireEvent.change(input, { target: { value: "Start triangles" } });
      fireEvent.submit(input.closest("form")!);
      await new Promise((r) => setTimeout(r, 600));
      expect(instances.length).toBe(1);
    } finally {
      delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    }
  });
});
