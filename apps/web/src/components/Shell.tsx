import { useLinkProps, useRouterState } from "@tanstack/react-router";
import { type ComponentPropsWithRef, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Announcer, AnnouncerProvider, useAnnouncements } from "../lib/announcer.js";
import { isLinkActive, useLinksToCurrentPage } from "../lib/links.js";
import { isSamePageName, type PageName, PageNameProvider } from "../lib/page-title.js";
import { Icon, type IconName } from "./Icon.js";

const NAV_ITEM_DEFS: Array<{ to: "/collections" | "/settings"; labelKey: string; icon: IconName }> = [
  { to: "/collections", labelKey: "nav_collections", icon: "collections" },
  { to: "/settings", labelKey: "nav_settings", icon: "settings" },
];

/** The repo's own license text, which is the license that governs this build. */
const LICENSE_URL = "https://github.com/solve4it/mycollections/blob/main/LICENSE";
/** SITE + BASE in apps/docs/site.mjs; the docs header links on to the repo. */
const DOCS_URL = "https://solve4it.github.io/mycollections/";

/** One nav destination, which both the sidebar and the bottom bar render. */
type NavTo = (typeof NAV_ITEM_DEFS)[number]["to"];

/**
 * A nav link that says what it is current *for* (#355).
 *
 * ARIA has two values and they are not interchangeable: `aria-current="page"`
 * is "the current page within a set of pages" — the link to the document you
 * are reading — and `aria-current="true"` is "the current item within a set".
 * A section link on `/collections/<id>` is the second of those, and saying
 * `page` tells a screen-reader user they are on a page they are not on. It is
 * the same false claim #354 removed from the 404, one step quieter.
 *
 * Hand-rolled from `useLinkProps` rather than rendered as a `<Link>` because
 * `<Link>` structurally cannot say anything else: `STATIC_ACTIVE_PROPS` in
 * `link.js` hardcodes `"aria-current": "page"` and is spread *after* the
 * caller's props, so no prop can change or remove it. `useLinkProps` is the
 * library's own documented hook for this — it returns the identical props
 * object, typed as anchor props — and `<Link>` itself is a thin wrapper around
 * it, which is also where the two keys dropped below come from: `type` and
 * `disabled` belong on a button, not an anchor, and `Link` strips them for the
 * same reason.
 *
 * Asked twice, because there are two questions. The first call carries this
 * page's active rule — prefix matching, except on a 404, where `exact` makes it
 * never active because no address the splat catches can *equal* a nav
 * destination (#354). The second asks the narrower question the `page` value
 * actually means: is this link the page on screen. Both are selector
 * subscriptions on the same location store, so the pair costs a comparison, not
 * a render.
 */
function NavLink({
  to,
  className,
  isNotFound,
  children,
}: {
  to: NavTo;
  className: string;
  isNotFound: boolean;
  children: ReactNode;
}) {
  const {
    "aria-current": _libraryValue,
    type: _type,
    disabled: _disabled,
    ...props
  } = useLinkProps({
    to,
    activeOptions: { exact: isNotFound },
    // Not what puts `data-status` on the link — the library does that
    // unconditionally. What passing it suppresses is the library's own
    // `className: "active"` default, which nothing here styles.
    activeProps: { "data-status": "active" },
    // `disabled` is in the object the hook returns but not in the anchor props
    // it claims to return, so it has to be named here to be dropped.
  }) as ComponentPropsWithRef<"a"> & { disabled?: boolean };
  const onThisPage = useLinksToCurrentPage(to);

  return (
    <a {...props} className={className} aria-current={onThisPage ? "page" : isLinkActive(props) ? "true" : undefined}>
      {children}
    </a>
  );
}

interface ShellProps {
  children: ReactNode;
}

/**
 * The title key of the deepest matched route that declares one (#24).
 *
 * `select` returns a string rather than the match array so the subscription
 * compares by value: returning `state.matches` would re-render the whole shell
 * on every router state change, title or no title.
 *
 * Searched from the deepest match outwards, so a future child route can name
 * itself more precisely than its parent. `findLast` would say this in one line
 * but is ES2023, and this package targets ES2022 (tsconfig.json).
 */
function usePageTitleKey(): string | undefined {
  return useRouterState({
    select: (state) => {
      for (let index = state.matches.length - 1; index >= 0; index--) {
        const titleKey = state.matches[index]?.staticData.titleKey;
        if (titleKey) return titleKey;
      }
      return undefined;
    },
  });
}

/**
 * Which page is on screen (#309), as the deepest match's own interpolated
 * pathname — `/collections/<id>`, telling two collections apart where the title
 * key cannot, since they share one.
 *
 * The match's pathname, emphatically not `state.location.pathname`: the two are
 * separate stores, and the location is pushed before the matches resolve, which
 * is what makes a location-based guard describe the page being left. A match's
 * pathname is interpolated when the match itself is built, so it is never ahead
 * of the `staticData` read beside it here.
 *
 * A separate `select` from the two around it rather than one returning an
 * object: each returns a primitive, so the subscription compares by value
 * instead of re-rendering the shell on every router state change. All three are
 * evaluated during the same render, so they cannot disagree about which page
 * this is.
 */
function usePageId(): string | undefined {
  return useRouterState({ select: (state) => state.matches[state.matches.length - 1]?.pathname });
}

/**
 * Whether the address matched no route at all (#354) — the splat route in
 * `routes/not-found.tsx`, which declares `staticData.notFound`.
 *
 * The nav's prefix matching is defensible on a real page inside a section:
 * `/collections/<id>` *is* within Collections. A 404 is within nothing. The URL
 * matched no route, so `/collections` is not a section the user is inside — it
 * is a string their wrong address happens to start with, and saying "current
 * page" about it names a destination they are not at.
 */
function useIsNotFound(): boolean {
  return useRouterState({
    select: (state) =>
      state.matches.some(
        // Two ways to be nowhere, and the shell means the question rather than
        // either answer. The splat route is what a user actually arrives at, and
        // carries the flag. `status: "notFound"` is the other path — a URL the
        // matcher could not decode, or a future `notFound()` from a loader,
        // which `router.ts` hands to `defaultNotFoundComponent` (`Match.js`
        // renders it off exactly this field). That one keeps the *real* route's
        // matches, so without this clause the nav would go back to marking a
        // section behind a 404 screen, silently: the page would still be named,
        // because `NotFoundScreen` publishes its own name.
        (match) => match.staticData.notFound === true || match.status === "notFound",
      ),
  });
}

/** Whether the matched route asks for no skip link and no nav (#371). */
function useIsBare(): boolean {
  return useRouterState({ select: (state) => state.matches.some((match) => match.staticData.bare === true) });
}

/** Whether the matched route's screen publishes a title of its own (#309). */
function useHasDynamicTitle(): boolean {
  return useRouterState({ select: (state) => state.matches.some((match) => match.staticData.dynamicTitle === true) });
}

export function Shell({ children }: ShellProps) {
  const { t } = useTranslation("common");
  const titleKey = usePageTitleKey();
  const pageId = usePageId();
  const hasDynamicTitle = useHasDynamicTitle();
  const isNotFound = useIsNotFound();
  const bare = useIsBare();
  const { messages: announcements, announce } = useAnnouncements();

  /**
   * The name the screen published for itself, if it has one yet (#309).
   *
   * Reset here, during render, rather than in an effect: an effect would leave
   * one commit in which this still holds the *previous* page's answer while
   * `pageId` already names the new one, and that commit is exactly where the
   * announcement below is decided. Adjusting state when a value it derives from
   * changes is React's documented alternative to that effect, and it costs a
   * second render pass of this component before anything is committed.
   */
  const [pageName, setPageName] = useState<PageName>({ status: "pending" });
  const [namedPageId, setNamedPageId] = useState(pageId);
  if (namedPageId !== pageId) {
    setNamedPageId(pageId);
    setPageName({ status: "pending" });
  }

  // Compared by value, so a screen re-publishing the name it published last
  // render — `usePageTitle` builds a fresh object every time — is not a state
  // change and does not re-render the shell.
  const publishPageName = useCallback((next: PageName) => {
    setPageName((current) => (isSamePageName(current, next) ? current : next));
  }, []);

  // Every route is a page for WCAG 2.4.2, and index.html has one static <title>
  // for all of them. The keys are namespaced ("settings:title"), which i18next
  // resolves through any `t`. Depending on the built string rather than on the
  // key is what makes the title follow a language change.
  //
  // A published name wins over the route's key, which is the stand-in for as
  // long as the screen has nothing better — while the query is in flight, and
  // for good if it fails.
  const routeTitle = titleKey ? t(titleKey) : undefined;
  const page = pageName.status === "named" ? pageName.name : routeTitle;
  const pageTitle = page ? t("page_title", { page }) : t("app_name");
  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  /**
   * Nothing tells a screen reader that a client-side navigation happened: the
   * content is replaced with no page load to announce, so the user is left on a
   * page they have no reason to think has changed.
   *
   * The region below is in the document from the start and empty; this fills it
   * afterwards, which is the part that matters. A live region inserted with its
   * text already inside is announced by VoiceOver but usually not by NVDA or
   * JAWS.
   *
   * Guarded on the previous page rather than an `isFirstRender` ref, which would
   * not survive StrictMode: the simulated remount preserves refs, so the second
   * pass would see `false` and announce the page the user just loaded. Comparing
   * values is idempotent — the replay finds them equal and returns.
   *
   * That page is `pageId`, the matched route's own pathname, and was the title
   * key until the title stopped being static (#309): two collections share one
   * key, so moving between them announced nothing — harmless only for as long as
   * both were called "Collection". Not `location.pathname`, which updates a
   * render before the matches resolve and so announces the page being left. And
   * not the translated title, which would announce the current page again every
   * time the language changes.
   *
   * `settled` is the other half. A page that names itself has published nothing
   * yet on the commit it arrives in, and announcing the stand-in there would
   * both say the wrong words and latch the guard, so the collection's real name
   * would never be announced at all. So the announcement waits — but only where
   * the route declared `dynamicTitle`, or a page that never publishes would wait
   * forever. `pageName` is reset above during the render that changes `pageId`,
   * so this can only ever be reading the current page's answer.
   *
   * A query that never settles therefore means no announcement rather than a
   * wrong one; see "Query state on the web" in DEVELOPMENT.md for what the app
   * treats as pending indefinitely.
   */
  const settled = !hasDynamicTitle || pageName.status !== "pending";
  const announcedPageId = useRef(pageId);
  useEffect(() => {
    if (announcedPageId.current === pageId) return;
    if (!settled) return;
    announcedPageId.current = pageId;
    announce(pageTitle);
  }, [pageId, settled, pageTitle, announce]);

  /**
   * __root.tsx keys the screen wrapper by pathname so the entrance animation
   * replays, which means every navigation unmounts the whole content subtree.
   * Whatever was focused inside it — a collection card, the back link, a form
   * control — goes with it, and focus falls to <body>: the tab sequence restarts
   * at the top of the document and a screen reader's virtual cursor drops to the
   * start of the page (WCAG 2.4.3).
   *
   * Guarded twice, and both guards matter. The nav sits outside that wrapper, so
   * a user moving through it keeps focus across the navigation; pulling focus to
   * <main> anyway would cost them their place in the nav on every click, and
   * would land them on a container that at that moment usually holds a skeleton.
   * And on first load nothing has been focused yet — activeElement is <body>
   * without anything having been taken away — so the pathname guard is what
   * stops the app opening with focus already inside the content, which would put
   * the skip link and the nav behind the user's first Tab.
   */
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const mainRef = useRef<HTMLElement>(null);
  const focusedPathname = useRef(pathname);
  useEffect(() => {
    if (focusedPathname.current === pathname) return;
    focusedPathname.current = pathname;
    const focused = document.activeElement;
    if (focused === null || focused === document.body) mainRef.current?.focus();
  }, [pathname]);

  return (
    <>
      {/* A skip link with nothing to skip goes with the nav it skips (#371). */}
      {!bare && (
        <a href="#main-content" className="skip-link">
          {t("skip_to_main")}
        </a>
      )}
      {/* Outside the shell and outside the pathname-keyed wrapper in __root.tsx:
          a region that is torn down and rebuilt on every navigation is a region
          inserted with its text already in it, which is the bug above. No
          role="status" — `aria-live` alone is the whole contract here, and the
          role would make every page-level getByRole("status") in the suite
          ambiguous with a region that is not about the page's status. Pages
          speak through it with `useAnnounce()` (lib/announcer.tsx). */}
      <Announcer messages={announcements} />
      <div className={bare ? "shell shell-bare" : "shell"}>
        {!bare && (
          <nav className="shell-sidebar" aria-label={t("aria_main_nav")}>
            <div className="sidebar-logo">
              <Icon name="logo" className="logo-mark" />
              {t("app_name")}
            </div>
            <div className="sidebar-nav">
              {NAV_ITEM_DEFS.map(({ to, labelKey, icon }) => (
                <NavLink key={to} to={to} className="touch-target" isNotFound={isNotFound}>
                  <Icon name={icon} />
                  {t(labelKey)}
                </NavLink>
              ))}
            </div>
            <div className="sidebar-foot">{t("local_first_stamp")}</div>
          </nav>
        )}

        {/* The paper column (#198): the page, then the footer. A plain wrapper
            with no role, so the sidebar keeps its full height beside it. */}
        <div className="shell-body">
          {/* tabIndex={-1} is what makes the skip link work: Safari and Firefox
              scroll to a fragment target but leave focus behind unless the target
              can hold it, so without this the link moves the viewport and nothing
              else (WCAG 2.4.1). -1 keeps it out of the tab order. */}
          {/* The provider adds no element of its own — it is how the screen inside
              hands its own name back out to the title and the announcement
              above (#309). */}
          <main className="shell-main" id="main-content" tabIndex={-1} ref={mainRef}>
            <PageNameProvider publish={publishPageName}>
              <AnnouncerProvider value={announce}>{children}</AnnouncerProvider>
            </PageNameProvider>
          </main>
          {/* The one contentinfo (#198): a sibling of <main>, never inside it or a
              <nav>, or a <footer> stops being a landmark. Rendered on bare screens
              too: its links leave the app, so #371's reason for dropping the nav
              does not apply. */}
          <footer className="shell-footer">
            <span>{t("footer_copyright")}</span>
            <a href={LICENSE_URL} rel="license" className="touch-target">
              {t("footer_license")}
            </a>
            <a href={DOCS_URL} className="touch-target">
              {t("footer_docs")}
            </a>
            {/* The version is build-time injected (see vite.config.ts), so it is
                interpolated rather than translated; only the label is a key. */}
            <span>{t("footer_version", { version: __APP_VERSION__ })}</span>
          </footer>
        </div>

        {!bare && (
          <nav className="shell-bottom-nav" aria-label={t("aria_bottom_nav")}>
            {NAV_ITEM_DEFS.map(({ to, labelKey, icon }) => (
              <NavLink key={to} to={to} className="bottom-nav-item touch-target" isNotFound={isNotFound}>
                <Icon name={icon} />
                <span>{t(labelKey)}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
