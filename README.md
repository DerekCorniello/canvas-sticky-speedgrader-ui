# Canvas SpeedGrader Sticky Panels

Keeps the submission file controls at the top of SpeedGrader's grading pane and the assignment comment editor at the bottom while the grading pane scrolls normally. Separate buttons show or hide past comments and the comment box while they are pinned. Past comments start hidden; the comment box starts visible. When the comment area reaches its normal place at the bottom of the pane, the buttons disappear and all comments and the full editor appear. A "Student Viewed" notice in the file area remains visible until the file area pins at the top. The extension does not read or send grades, comments, or submissions outside the page.

This version targets the modern SpeedGrader at `https://*.instructure.com/courses/.../gradebook/speed_grader`. It uses Canvas's `data-testid` attributes instead of generated CSS class names. If your institution uses a custom Canvas domain, add its HTTPS match pattern to `manifest.json` before loading the extension.

## Install locally

- Chrome, Edge, Brave, or Opera: open the browser's extensions page, enable Developer mode, choose **Load unpacked**, and select this folder.
- Firefox: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json`. Firefox removes temporary add-ons when it closes.

Reload an open SpeedGrader tab after installing. The layout activates when the modern grading pane, rubric control, and comment editor are present. At window heights below 650 px, Canvas's original scrolling layout remains in use.

## Check the layout

Open a submitted assignment with file links, a long rubric, and several existing comments. Scroll the grading pane and verify that the file links remain at the top while the comment editor and Submit Comment button remain at the bottom. Show past comments and check that they stack below the heading and scroll within a bounded area. Hide the past comments while leaving the comment box open, then hide the comment box while showing the past comments. Continue scrolling until the rubric ends; the buttons should disappear and the full comments and editor should appear. Scroll back into the rubric to restore the pinned controls. The sticky backgrounds should reach both edges of the grading pane, including after resizing it. Switch students and repeat. The earlier layout was checked in Zen and Chromium; the current changes need a new live check.

The `demo/` directory has a test assignment, a ten-row rubric in `rubric.csv` for Canvas Enhanced Rubrics import, and a Python submission for Canvas Student View. Submit the file as the Test Student, leave Student View, and open the submission in SpeedGrader. Do not reset the Test Student before capturing screenshots, because resetting clears its activity.

The extension icon is in `icons/`. `source.svg` is the editable original; the PNG files are referenced by `manifest.json` and included in store packages.

Run `npm run lint`, `npm run format:check`, and `npm test` for the local checks. No install step or build is needed.
