This file gives AI coding assistants (Claude Code, etc.) and new developers a
fast on-ramp to this repository. Keep it short, factual, and up to date: when
behavior here drifts from the code, update this document in the same PR.

## AI Coding Agent Ground Rules

1. Ask, don't assume. If something is unclear, ask before writing a single line. Never make silent assumptions about intent, architecture, or requirements.

2. Simplest solution first. Always implement the simplest thing that could work. Do not add abstractions or flexibility that weren't explicitly requested.

3. Don't touch unrelated code. If a file or function is not directly part of the current task, do not modify it, even if you think it could be improved.

4. Flag uncertainty explicitly. If you are not confident about an approach or technical detail, say so before proceeding. Confidence without certainty causes more damage than admitting a gap.

## Project Overview

`@shopgate-project/video-feed` is a frontend-only Shopgate Connect extension. It adds a widget for
Pages (CMS 2): an endless feed of full-screen videos with products. It also offers a tab bar entry
and sends tracking events.

## Tech Stack

- TypeScript, React 17, `react-redux`
- `@shopgate/engage` (peer `>=7.35.0`), styling through `makeStyles` from `@shopgate/engage/styles`
- ESLint 8 with `@shopgate/eslint-config`, Jest 29 through `@shopgate/pwa-unit-test`

## Common Commands

Run these in `frontend/`:

```sh
sfw --verbose npm ci
sfw --verbose npm run lint
sfw --verbose npm run typecheck
sfw --verbose npm test
```

Lint, types and tests need the generated `frontend/config.json`. In a fresh clone create it with
the content `{}`.

## Repository Structure

- `extension-config.json`: manifest, components and the settings `tabBarPage` and
  `tabBarLabel`.
- `widget-config-definitions.json`: the form of the widget in the page editor. Its ids are the ids
  of the `widgets` components, its codes are the keys the widget reads from `useWidget().config`.
- `frontend/widgets/VideoFeed`: the widget.
  - `hooks/useFeedScroll.ts`: scroll position, restoring the last video. The snapping is in
    `helpers/createFeedSnapping.ts`.
  - `hooks/useHeader.ts`: lays the header over the page and hides it while a video is on screen.
  - `hooks/useTabBarSettings.ts`: reads the settings of the tab bar for the height of the videos. The
    extension never changes the tab bar itself.
  - `hooks/useMessagePosition.ts`: places the messages of the app above the texts of the video.
  - `hooks/useHorizontalSwipe.ts`: the swipes to the left and right.
  - `components/Feed.tsx`: the list, endless or not. Only the video on screen and its neighbours have
    content.
  - `components/Preview.tsx`: the page editor. It shows the real slides, but none of them is active.
- `frontend/tracking`: the events. `session.ts` shares the video on screen with `subscriptions.ts`.

## Pitfalls

- The scroll container belongs to the page (`ViewContext`), not to the widget. Everything the widget
  sets there, and on `#AppHeader`, is removed when the page leaves the screen.
- CSS snapping is only on between the videos. As long as a page has snap points, iOS cuts every swipe
  to about a third of its way, and switching snapping on while the page glides slows it down at once.
  Outside the videos `helpers/createFeedSnapping.ts` catches the page at the first or last video.
- Setting `scrollTop` doesn't end the momentum of a page. The feed sets `overflow-y: hidden` for a few
  frames to take over.
- The place where the page rests above the feed must not depend on whether the tab bar is hidden on
  scroll (`helpers/getPeekHeight.ts`). Otherwise the page moves, which shows or hides the tab bar
  again, without an end.
- From PWA 7.36 the tab bar can stand at the side of the screen.
- Widgets above the feed can end between two pixels, while iOS only scrolls to whole ones. The first
  video then leaves a thin line of the page free, which the shadow of the feed covers.
- On iOS the content of the page is higher than its container, so heights are measured at
  `.engage__widgets`.
- The PWA restores the scroll position of a page in an animation frame after mounting. The feed
  restores its video in a frame after that.
- The PWA moves widgets 40 px while they fade in. The feed switches that off for its container,
  otherwise WebKit snaps to the moved position and the first video stays off by 40 px.
- The tab bar opens the page with `isFromTabBar` in the state of the route. Without widgets above,
  the feed then shows no close button.
- Cart and favorites are tracked through the streams of the PWA, so every button that adds a product
  of the video counts, including the sheet to pick a variant.
- Don't name event parameters `item_id` or `item_name`. Google Analytics reserves these names and allows
  no custom dimension for them, so reports could not be split by product. Parameters for dimensions have
  to be texts: Google Analytics reads no numbers from apps there.
- WebKit draws a starting video black until its first picture is there, also over the poster. The video
  therefore stays invisible until `requestVideoFrameCallback` or the first progress.
- Remove and add messages outside of React's event handling (`helpers/showMessage.ts`). In one update,
  a message that is about to leave takes the new one with it.
- Name no module like a JSON file next to it (`config.ts` beside `config.json`): webpack takes the
  JSON file for an import without file extension, TypeScript the module.
- Renaming the widget or the extension breaks every page and tab bar that uses them.
