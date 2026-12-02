import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render as baseRender, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToken, setToken } from "../lib/api-client.js";
import { routeTree } from "../routeTree.js";

// A connected app. Without a token /collections redirects to /setup, which
// renders no nav at all (#371) — so these would be asserting on the one screen
// that is deliberately bare.
// The connected screens query, so they need a client; the requests themselves
// never resolve here and the screen stays on its skeleton, which is all a test
// of the shell around it needs.
beforeEach(() => {
  setToken("test-token");
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise(() => {})),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  clearToken();
  localStorage.clear();
});

function render(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return baseRender(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeRouter(initialPath = "/collections") {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return router;
}

describe("Shell layout", () => {
  it("renders sidebar navigation", async () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(await screen.findByRole("navigation", { name: /main navigation/i })).toBeInTheDocument();
  });

  it("renders bottom navigation", async () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(await screen.findByRole("navigation", { name: /bottom navigation/i })).toBeInTheDocument();
  });

  it("renders a skip-to-content link for keyboard users", async () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(await screen.findByRole("link", { name: /skip to main content/i })).toBeInTheDocument();
  });

  it("has a main landmark for the content area", async () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(await screen.findByRole("main")).toBeInTheDocument();
  });

  it("makes main a focus target so the skip link actually moves focus (#24)", async () => {
    // Safari and Firefox scroll to a fragment target but leave focus where it
    // was unless the target is focusable, which turns the skip link into a
    // no-op for the keyboard users it exists for (WCAG 2.4.1). tabindex="-1"
    // makes it programmatically focusable without adding it to the tab order.
    render(<RouterProvider router={makeRouter()} />);
    const main = await screen.findByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it("nav items carry the touch-target CSS class (≥44px hit area)", async () => {
    render(<RouterProvider router={makeRouter()} />);
    await screen.findByRole("navigation", { name: /main navigation/i });
    const navLinks = screen.getAllByRole("link", { name: /collections|settings/i });
    for (const link of navLinks) {
      expect(link).toHaveClass("touch-target");
    }
  });

  it("nav items use inline SVG icons, hidden from assistive tech (#221)", async () => {
    render(<RouterProvider router={makeRouter()} />);
    await screen.findByRole("navigation", { name: /main navigation/i });
    const navLinks = screen.getAllByRole("link", { name: /collections|settings/i });
    expect(navLinks.length).toBe(4); // two destinations × sidebar + bottom nav
    for (const link of navLinks) {
      const icon = link.querySelector("svg.icon");
      expect(icon, `${link.textContent} must render an inline SVG icon`).not.toBeNull();
      expect(icon).toHaveAttribute("aria-hidden", "true");
      // The label is the accessible name; the icon must not add to it.
      expect(link.textContent).toMatch(/^(Collections|Settings)$/);
    }
  });

  it("shows the drawer mark beside the wordmark (#221)", async () => {
    render(<RouterProvider router={makeRouter()} />);
    const logo = (await screen.findByText("MyCollections")).closest(".sidebar-logo");
    expect(logo?.querySelector("svg.icon")).toBeInTheDocument();
  });

  it("states the version once: the cabinet keeps its stamp, the footer has the number (#198, #222)", async () => {
    render(<RouterProvider router={makeRouter()} />);
    const stamp = (await screen.findByText("LOCAL-FIRST")).closest(".sidebar-foot");
    expect(stamp).toHaveTextContent(/^LOCAL-FIRST$/);
    // The version is injected at build time from the release-please manifest, so
    // assert the real value, and that it appears in exactly one place.
    expect(screen.getAllByText(new RegExp(__APP_VERSION__.replaceAll(".", "\\.")))).toHaveLength(1);
    expect(
      within(screen.getByRole("navigation", { name: /main navigation/i })).queryByText(/\d+\.\d+\.\d+/),
    ).toBeNull();
  });

  it("Collections nav links point to /collections", async () => {
    render(<RouterProvider router={makeRouter()} />);
    await screen.findByRole("navigation", { name: /main navigation/i });
    const links = screen.getAllByRole("link", { name: /^collections$/i });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "/collections");
    }
  });
});

describe("App footer (#198)", () => {
  it("closes the page with one top-level contentinfo: attribution, license, docs and version", async () => {
    render(<RouterProvider router={makeRouter()} />);
    const footer = await screen.findByRole("contentinfo");
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(footer.tagName).toBe("FOOTER");
    // A <footer> is contentinfo by itself; an explicit role is redundant.
    expect(footer).not.toHaveAttribute("role");
    // Nested in any of these, a <footer> maps to generic and stops being a landmark.
    expect(footer.closest("main, nav, article, aside, section"), "contentinfo must be top-level").toBeNull();
    expect(within(footer).getByText("© Solve4It")).toBeInTheDocument();
    expect(within(footer).getByText(`Version ${__APP_VERSION__}`)).toBeInTheDocument();
    expect(__APP_VERSION__, "the injected version must look like a semver").toMatch(/^\d+\.\d+\.\d+/);
    const links = within(footer).getAllByRole("link");
    // Exactly two tab stops, both leaving in the same tab.
    expect(
      links.map((link) => [
        link.textContent,
        link.getAttribute("href"),
        link.getAttribute("rel"),
        link.getAttribute("target"),
      ]),
    ).toEqual([
      ["Apache-2.0 License", "https://github.com/solve4it/mycollections/blob/main/LICENSE", "license", null],
      ["Documentation", "https://solve4it.github.io/mycollections/", null, null],
    ]);
    for (const link of links) expect(link).toHaveClass("touch-target");
  });

  it("reads after the content and before the bottom bar, outside the keyed screen", async () => {
    render(<RouterProvider router={makeRouter()} />);
    const footer = await screen.findByRole("contentinfo");
    const main = screen.getByRole("main");
    const bottomNav = screen.getByRole("navigation", { name: /bottom navigation/i });
    expect(main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(footer.compareDocumentPosition(bottomNav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The pathname-keyed wrapper in __root.tsx remounts on every navigation; the
    // footer must not go with it.
    expect(footer.closest(".screen")).toBeNull();
  });

  it("keeps the footer on the bare setup screen (#371)", async () => {
    clearToken();
    render(<RouterProvider router={makeRouter("/setup")} />);
    expect(await screen.findByRole("contentinfo")).toHaveTextContent(`Version ${__APP_VERSION__}`);
    expect(screen.queryAllByRole("navigation")).toHaveLength(0);
  });

  it("keeps the footer on a wrong address", async () => {
    render(<RouterProvider router={makeRouter("/no-such-page")} />);
    await screen.findByRole("heading", { name: "Page not found" });
    expect(screen.getByRole("contentinfo")).toHaveTextContent("© Solve4It");
  });
});
