# Canvas SpeedGrader Sticky Panels

Keeps the submission file controls at the top of SpeedGrader's grading pane and the assignment comment editor at the bottom while the grading pane scrolls normally. Separate buttons show or hide past comments and the comment box. Past comments start hidden, and their button appears only when there are past comments. The comment box starts visible. Scrolling does not change either setting. A "Student Viewed" notice in the file area remains visible until the file area pins at the top. The extension does not read or send grades, comments, or submissions outside the page.

This version targets the modern SpeedGrader at `https://*.instructure.com/courses/.../gradebook/speed_grader`. It supports both a rubric opened through a View Rubric button and a rubric already visible in the Rubric & Feedback tab. It uses Canvas's `data-testid` attributes instead of generated CSS class names. If your institution uses a custom Canvas domain, add its HTTPS match pattern to `manifest.json` before loading the extension.

## Screenshots

These captures use a sandbox measurement assignment and Canvas's Test Student. The `demo/` directory contains an example submission for the same assignment.

![The submitted Python file stays visible while the rubric scrolls](demo/screenshots/02-files-pinned.png)

The submitted file stays at the top of the grading pane while the rubric moves underneath it. The assignment comment controls stay at the bottom. The README uses the original full resolution captures in `demo/screenshots/`. `demo/store/` contains only the upload-ready, 24-bit RGB PNGs without alpha. The five store screenshots are 1280 x 800; Chrome does not accept 1200 x 800.

| View | Full resolution capture | Dashboard screenshot |
| --- | --- | --- |
| Rubric at the top | [Original](demo/screenshots/01-rubric-top.png) | [01-rubric-top.png](demo/store/01-rubric-top.png) |
| Files pinned while grading | [Original](demo/screenshots/02-files-pinned.png) | [02-files-pinned.png](demo/store/02-files-pinned.png) |
| Comment box open | [Original](demo/screenshots/03-comment-box.png) | [03-comment-box.png](demo/store/03-comment-box.png) |
| Past comments expanded | [Original](demo/screenshots/04-past-comments.png) | [04-past-comments.png](demo/store/04-past-comments.png) |
| Graded overview | [Original](demo/screenshots/05-graded-overview.png) | [05-graded-overview.png](demo/store/05-graded-overview.png) |

The store copy of screenshot 4 masks the instructor's name and avatar. The [small promo tile](demo/store/promo-small.png) is 440 x 280; the [optional marquee tile](demo/store/promo-marquee.png) is 1400 x 560. Editable SVG sources are in `demo/store-source/`; do not upload those to the store.

## Install locally

- Chrome, Edge, Brave, or Opera: open the browser's extensions page, enable Developer mode, choose **Load unpacked**, and select this folder.
- Firefox: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json`. Firefox removes temporary add-ons when it closes.

Reload an open SpeedGrader tab after installing. The layout activates when the modern grading pane, rubric content or control, and comment editor are present. At window heights below 650 px, Canvas's original scrolling layout remains in use.

## Check the layout

Open a submitted assignment with file links, a long rubric, and several existing comments. Scroll the grading pane and verify that the file links remain at the top while the comment editor and Submit Comment button remain at the bottom. Show past comments and check that they stack below the heading and scroll within a bounded area. Hide the past comments while leaving the comment box open, then hide the comment box while showing the past comments. The sticky backgrounds should reach both edges of the grading pane, including after resizing it. Switch students and repeat in both the rubric button and Rubric & Feedback tab layouts.

The `demo/` directory has a test assignment, a ten-row rubric in `rubric.csv` for Canvas Enhanced Rubrics import, and a Python submission for Canvas Student View. Submit the file as the Test Student, leave Student View, and open the submission in SpeedGrader. Do not reset the Test Student before capturing screenshots, because resetting clears its activity.

The extension icon is in `icons/`. `source.svg` is the editable original; the PNG files are referenced by `manifest.json` and included in store packages.

## License

The extension code and original artwork are available under the [MIT License](LICENSE). The demo screenshots contain Canvas interface elements; the MIT license does not grant rights to those third-party elements.

## Test Canvas environments

UC's Canvas test environment is at `https://uc.test.instructure.com`. If your account can access it, use a test course and Test Student to exercise SpeedGrader without changing the live course. The current extension match pattern covers this domain. Canvas periodically replaces test environment changes with production data, and its feature settings can differ from production.

Instructure also provides a [Docker setup for running Canvas locally](https://github.com/instructure/canvas-lms/blob/master/doc/docker/developing_with_docker.md). That setup is much larger than this extension. Its default `http://canvas.docker` address does not match the extension's HTTPS Instructure pattern, so a local test requires a separate development match pattern in `manifest.json`.

## Publish

1. Test the current code in Zen and Chromium. Reload the unpacked extension and the SpeedGrader tab after each code change. Check the two rubric layouts, file pinning, both comment controls, and panel resizing.
2. Run `npm run package` to create `dist/canvas-speedgrader-sticky-panels-0.1.0.zip`. The script requires the system `zip` command, checks that the package and manifest versions match, and includes only the manifest, content script, stylesheet, PNG icons, and MIT license. It replaces an existing ZIP of the same version. The `dist/` directory is ignored by Git.
3. In the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), create an item and upload the ZIP. Fill in the Store Listing, Privacy, Distribution, and Test instructions tabs. Choose **Unlisted** if people should install through a link without search discovery, or **Public** if the listing should be searchable. Both go through review. Upload the five numbered PNGs in `demo/store/` as screenshots, with `02-files-pinned.png` first. Upload `promo-small.png` as the small promo tile and `promo-marquee.png` if you want the optional marquee tile. The icon comes from the ZIP. [Chrome publishing guide](https://developer.chrome.com/docs/webstore/publish/)
4. In the [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/), submit the same ZIP as an add-on **listed on this site**. Add a description, screenshots, a license choice, and reviewer notes. Mozilla validates and signs the extension. A listed add-on gets an installation page and automatic updates. [Firefox submission guide](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/)

The extension needs a Canvas account with access to SpeedGrader for a reviewer to see it work. Provide a separate demo account and test assignment if possible. Do not submit institutional sign-in credentials. Canvas Lite is a possible demo environment, but check that its SpeedGrader uses the supported layout before relying on it for review.

## Privacy

The extension reads the current SpeedGrader page to locate the rubric, submitted file controls, comment controls, and a Student Viewed notice. It changes their layout in that tab. It does not send page data to a server, store it, or track use. It does not request grades or submissions through the Canvas API. See the [privacy policy](PRIVACY.md) for the full disclosure.

Run `npm run lint`, `npm run format:check`, and `npm test` for the local checks. No install step is needed. Run `npm run package` when you need a store upload ZIP.
