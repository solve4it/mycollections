import { type LinkProps, useLinkProps } from "@tanstack/react-router";

/**
 * What `activeOptions` a link inside a screen's own content should take (#354).
 *
 * `Link` decides it is active by *prefix* match, and an active link carries a
 * hardcoded `aria-current="page"` and `data-status="active"`
 * (`link.js`, `STATIC_ACTIVE_PROPS` — spread after the caller's props, so no
 * prop can take them back off; `activeOptions` is the only lever there is).
 *
 * Prefix matching is right for the nav, which describes where the user *is*:
 * `/collections/<id>` is a page inside the Collections section, and marking the
 * section is the ordinary reading of `aria-current="page"`. It is wrong for
 * every back link and every way out of a failure, because those point at an
 * ancestor of the current URL by nature — so they match that prefix always, and
 * announced "current page" about the one link the user was about to follow
 * *away*. The detail screen's "All collections", the editor's two back links,
 * and the recovery links on the 404 and the crash screen were all doing it.
 *
 * `exact` rather than a hard suppression because it is the specification's own
 * reading — `aria-current="page"` marks "the current page within a set of
 * pages", and a link is that only when it points at the page you are on.
 *
 * That rule also answers a second question: does following this link go
 * anywhere at all? A link that is `exact`-active points at the URL already in
 * the address bar. On the crash screen that makes the way out a dead control —
 * it re-mounts the match that just threw — so `RouteError` asks
 * `useLinksToCurrentPage` and leaves the link out there (#356). No crash screen
 * therefore carries `aria-current`. A search string keeps the link, because
 * following it then leads to a different address.
 */
export const CONTENT_LINK_ACTIVE_OPTIONS: LinkProps["activeOptions"] = { exact: true };

/**
 * Whether `useLinkProps` considered the link active.
 *
 * Read through a cast because the hook types its result as plain anchor props,
 * which carry no `data-*` keys — `data-status` is nonetheless what the library
 * sets, and what `global.css` styles the active item from.
 */
export function isLinkActive(props: object): boolean {
  return (props as { "data-status"?: string })["data-status"] === "active";
}

/**
 * Whether a link to `to` would point at the page on screen — `Link`'s own
 * `exact` rule (trailing slash ignored, search compared strictly), so this is
 * true exactly when such a link would carry `aria-current="page"`.
 */
export function useLinksToCurrentPage(to: LinkProps["to"]): boolean {
  return isLinkActive(useLinkProps({ to, activeOptions: CONTENT_LINK_ACTIVE_OPTIONS }));
}
