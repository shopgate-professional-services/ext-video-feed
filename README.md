# Shopgate Connect - Extension Video Feed

An endless feed of full-screen videos with products for the Shopgate app. Merchants add it as a widget in the page editor, either on a page of its own or at the end of another page such as the start page.

## Features

- One swipe up or down moves one video. After the last video the list starts again, unless the setting [`endlessFeed`](#endlessfeed) is off.
- Every video can have up to 5 products, shown as cards with their price, a favorites button and a cart button.
- A swipe to the right saves the product in front, a swipe to the left opens it. Swipes that start at the edge of the screen are left to the system.
- Videos start muted, a button at the top left turns the sound on. A tap pauses the video.
- A close button at the top right leaves the feed: it leads to the widgets above the feed or, on a page of its own, to the page before. On a page of its own it is missing when the tab bar opened the page.
- Optional title, text and captions per video.
- Optional tab "Videos" for the tab bar.
- Events for Google Analytics 4, see [Google Analytics](#google-analytics).
- Texts in all languages of the theme: Czech, Dutch, English, Finnish, French, German, Greek, Hungarian, Italian, Polish, Portuguese, Romanian, Spanish and Swedish.

## Requirements

- PWA 7.35.0 or newer
- Pages (CMS 2)

## Setup

1. Deploy the extension.
2. Add the widget "Video feed" to a page:
   - **Own page:** the feed is the only widget of the page.
   - **End of a page**, such as the start page: the feed is the last widget. Nothing can follow it, since it never ends. Widgets can follow when [`endlessFeed`](#endlessfeed) is off.

   Use only one video feed per page.
3. Optional: add the tab "Videos" to the tab bar in the theme settings. It opens the page from the setting [`tabBarPage`](#tabbarpage), and [`tabBarLabel`](#tabbarlabel) changes its name. The extension never adds the tab by itself.
4. Optional: create the custom definitions in Google Analytics, see [Google Analytics](#google-analytics).

### Widget settings

The widget has a list of up to 50 videos. The feed shows them in this order.

| Setting | Required | Description |
| --- | --- | --- |
| Video URL (MP4) | yes | https link to the file. Links to YouTube, Instagram or TikTok do not work. |
| Preview image | yes | Shown until the video plays, and when the device does not allow it to start. |
| Products | yes | The first 5 products are shown. |
| Title | no | Shown above the products. Also names the video in Google Analytics. |
| Text | no | Shown below the title. |
| Captions URL (VTT) | no | https link to a WebVTT file. |

### Video files

The extension has no upload. The files have to be on a server or CDN that is reachable by https.

- **Recommended format:** portrait (9:16), 720 x 1280, MP4 with H.264, up to 30 seconds and 8 MB.
- **Videos:** the server has to support byte-range requests, otherwise iOS does not play the file.
- **Captions:** the server has to allow requests from the app (CORS).

## Configuration

Changed settings apply after the next deployment.

#### endlessFeed

Type `Boolean`, default `true`. Whether the list of videos starts again after the last one. With `false` the feed ends with the last video, and the widgets below it can be reached. The setting applies to every feed of the app.

```json
{
  "endlessFeed": false
}
```

#### tabBarPage

Type `String`, default `videos`. Code of the page that the tab "Videos" opens.

```json
{
  "tabBarPage": "videos"
}
```

The example opens `/page/videos`.

#### tabBarLabel

Type `String`, default `null`. Name of the tab in the tab bar. Without a value the tab is called "Videos" in the language of the app. An own name is not translated.

```json
{
  "tabBarLabel": "Reels"
}
```

## Google Analytics

The extension sends custom events that show how far customers watch and which videos lead to products. They need no settings in the extension: they use the tracking of the app and reach Google Analytics 4 when it is connected to the app. The cookie consent of the app applies to them like to its other events. Further trackers that are connected to the app can receive the events as well.

### Events

| Event | Sent when | Own parameters |
| --- | --- | --- |
| `video_feed_view` | a video has played for one second | - |
| `video_feed_watched` | the customer leaves a video, also by opening a product, after watching at least one second. Not sent when the app is closed. | `seconds`, `percent` |
| `video_feed_product_open` | a product is opened from the feed | `product_id`, `product_name`, `method` |
| `video_feed_add_to_cart` | the customer adds a product of the video to the cart | `product_id`, `product_name`, `price`, `currency`, `quantity` |
| `video_feed_add_to_wishlist` | a product of the video is saved | `product_id`, `product_name`, `price`, `currency`, `method` |

The events of the app for the cart and the favorites are sent as well, so existing reports stay the same.

Products that customers add on the product page count for the product page only, also when they came from the feed.

### Parameters

| Parameter | In | Content |
| --- | --- | --- |
| `video` | every event | Title of the video. Without a title its number in the list. |
| `position` | every event | Running number of the video in the feed, starting at 1. It goes on when the list starts again: with 5 videos, 6 is the first video for the second time. |
| `placement` | every event | `start_page` or `page` |
| `seconds` | `video_feed_watched` | Seconds watched, repeats included |
| `percent` | `video_feed_watched` | Share of the video that was watched, at most 100 |
| `method` | `video_feed_product_open` | `tap`, `swipe`, or `cart` for the cart button of a product with options |
| `method` | `video_feed_add_to_wishlist` | `button` or `swipe` |
| `product_id`, `product_name` | product events | Product ID and name, in the cart those of the chosen variant |
| `price`, `currency` | cart and favorites | Unit price and currency of the product |
| `quantity` | `video_feed_add_to_cart` | Number of pieces |

Reports group the videos by `video`. Give every video its own title and keep it, otherwise one video shows up as several. Titles that differ by language count separately, too.

### Set up Google Analytics 4

The events show up without any setup. Their parameters only show up in reports once they are registered as custom definitions. This has to be done once per property and needs the role Editor or Administrator.

1. In Google Analytics open **Admin > Data display > Custom definitions**.
2. On the tab **Custom dimensions** create one dimension with the scope **Event** for each of these parameters:

   | Dimension name | Event parameter |
   | --- | --- |
   | Video | `video` |
   | Video position | `position` |
   | Video placement | `placement` |
   | Video method | `method` |
   | Video product ID | `product_id` |
   | Video product name | `product_name` |

3. On the tab **Custom metrics** create one metric for each of these parameters:

   | Metric name | Event parameter | Unit of measurement |
   | --- | --- | --- |
   | Video seconds | `seconds` | Seconds |
   | Video percent | `percent` | Standard |
   | Video quantity | `quantity` | Standard |

4. Open the feed in the app, watch a video and open a product. The events appear in the **Realtime** report in the card **Event count by Event name**.

It takes 24 to 48 hours until the new dimensions and metrics can be used in reports.

`currency` is not in the tables, since Google [reserves](https://support.google.com/analytics/answer/13316687) this name and allows no custom definition for it.

More in the help of Google: [custom dimensions](https://support.google.com/analytics/answer/14239696), [custom metrics](https://support.google.com/analytics/answer/14239619).

### Questions the events answer

| Question | Calculation |
| --- | --- |
| Which videos are watched the longest? | `seconds` divided by the number of `video_feed_watched`, per `video` |
| Which videos lead to product pages? | number of `video_feed_product_open` divided by the number of `video_feed_view`, per `video` |
| Which videos lead to the cart? | number of `video_feed_add_to_cart` divided by the number of `video_feed_view`, per `video` |
| Which products do customers pick from the videos? | number of `video_feed_product_open` and `video_feed_add_to_cart` per `product_name` |
| How far do customers scroll? | number of `video_feed_view` per `position` |
| Does the feed work better on the start page or on its own page? | the same numbers per `placement` |
| Do customers use the swipes? | number of `video_feed_product_open` and `video_feed_add_to_wishlist` per `method` |

## Styling

Classes for custom CSS: `video-feed`, `video-feed__slide`, `video-feed__content`, `video-feed__title`, `video-feed__text`, `video-feed__captions`, `video-feed__products`, `video-feed__product`, `video-feed__product-name`, `video-feed__product-price`, `video-feed__controls`, `video-feed__close`, `video-feed__progress`, `video-feed__hint`.

## Changelog

See the [CHANGELOG](./CHANGELOG.md).

## About Shopgate

Shopgate is the leading mobile commerce platform.

Shopgate offers everything online retailers need to be successful in mobile. Our leading
software-as-a-service (SaaS) enables online stores to easily create, maintain and optimize native
apps and mobile websites for the iPhone, iPad, Android smartphones and tablets.

## License

This extension is available under the Apache License, Version 2.0.

See the [LICENSE](./LICENSE) file for more information.
