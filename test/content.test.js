const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');

function element(tagName = 'DIV') {
  const classes = new Set();
  const properties = new Map();
  const attributes = new Map();
  const listeners = new Map();
  return {
    tagName,
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
      toggle: (name, force) => {
        if (force) classes.add(name);
        else classes.delete(name);
      },
    },
    style: { setProperty: (name, value) => properties.set(name, value), getPropertyValue: (name) => properties.get(name) },
    getBoundingClientRect: () => ({ height: 40, left: 0, right: 500 }),
    clientTop: 0,
    scrollTop: 0,
    parentElement: null,
    nextElementSibling: null,
    querySelector: () => null,
    appendChild(child) { child.parentElement = this; this.child = child; },
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
    dispatch(name) { listeners.get(name)?.(); },
    click() { this.onclick?.(); },
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
  };
}

function fixture(fileTagName = 'SECTION', commentGap = false, withAttachment = true) {
  const viewport = element();
  const panel = element('ASIDE');
  const assessment = element('SPAN');
  const content = element('SPAN');
  const submission = element('SECTION');
  const metadata = element('DIV');
  const files = element(fileTagName);
  const attachment = element('BUTTON');
  const viewedNotice = element('SPAN');
  const rubric = element();
  const rubricButton = element('BUTTON');
  const commentHeading = element('SPAN');
  const commentsLabel = element('SPAN');
  const gap = element('SECTION');
  const comments = element('SECTION');
  const commentInput = element('SPAN');
  const submitComment = element('BUTTON');

  panel.parentElement = viewport;
  assessment.parentElement = panel;
  assessment.firstElementChild = content;
  content.parentElement = assessment;
  submission.parentElement = content;
  submission.nextElementSibling = metadata;
  metadata.parentElement = content;
  metadata.nextElementSibling = files;
  files.parentElement = content;
  files.previousElementSibling = metadata;
  attachment.parentElement = files;
  viewedNotice.parentElement = files;
  viewedNotice.textContent = 'Student Viewed Document';
  rubric.parentElement = content;
  rubricButton.parentElement = rubric;
  commentHeading.parentElement = content;
  commentHeading.nextElementSibling = commentGap ? gap : comments;
  commentsLabel.parentElement = commentHeading;
  commentHeading.querySelector = (selector) => selector === '.sg-comments-toggle' ? commentHeading.child ?? null : null;
  gap.parentElement = content;
  gap.nextElementSibling = comments;
  comments.parentElement = content;
  commentInput.parentElement = comments;
  submitComment.parentElement = comments;

  panel.querySelector = (selector) => selector === '#assessment' ? assessment : null;
  const targets = new Map([
    ['[data-testid="single-submission-info"]', submission],
    ['[data-testid="view-rubric-button"]', rubricButton],
    ['[data-testid="comments-label"]', commentsLabel],
    ['[data-testid="assignment-comment-input"]', commentInput],
    ['[data-testid="submit-comment-button"]', submitComment],
  ]);
  content.querySelector = (selector) => {
    if (selector === '.sg-sticky-comments') return comments.classList.contains('sg-sticky-comments') ? comments : null;
    return targets.get(selector) ?? null;
  };
  content.querySelectorAll = (selector) => selector === '[data-testid^="submission-attachment-link-"]' && withAttachment ? [attachment] : [];
  files.querySelectorAll = (selector) => selector === '*' ? [viewedNotice, attachment] : [];
  metadata.querySelectorAll = () => [];

  return { viewport, panel, assessment, content, submission, metadata, files, attachment, viewedNotice, rubric, rubricButton, commentHeading, comments, targets };
}

function run(page, pathname) {
  const resizeObservers = [];
  vm.runInNewContext(script, {
    location: { pathname },
    document: {
      documentElement: element('HTML'),
      createElement: (tagName) => element(tagName.toUpperCase()),
      querySelector: (selector) => {
        if (selector === '[data-testid="speedgrader-grading-panel"]') return page.panel;
        if (selector === '.sg-sticky-content') return page.content.classList.contains('sg-sticky-content') ? page.content : null;
        return null;
      },
    },
    MutationObserver: class { observe() {} },
    getComputedStyle: () => ({ position: 'sticky' }),
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; resizeObservers.push(this); }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: (callback) => callback(),
  });
  return resizeObservers;
}

test('pins the intended regions on a modern SpeedGrader page', () => {
  const page = fixture();
  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.content.style.getPropertyValue('--sg-comments-height'), '40px');
  assert.equal(page.content.classList.contains('sg-sticky-unclip'), true);
  assert.equal(page.assessment.classList.contains('sg-sticky-unclip'), true);
  assert.equal(page.panel.classList.contains('sg-sticky-unclip'), false);
  assert.equal(page.submission.classList.contains('sg-sticky-submission'), false);
  assert.equal(page.metadata.classList.contains('sg-sticky-files'), false);
  assert.equal(page.files.classList.contains('sg-sticky-files'), true);
  assert.equal(page.viewedNotice.classList.contains('sg-student-viewed-notice'), true);
  assert.equal(page.attachment.classList.contains('sg-student-viewed-notice'), false);
  assert.equal(page.rubric.classList.contains('sg-sticky-rubric'), true);
  assert.equal(page.commentHeading.classList.contains('sg-sticky-comment-heading'), true);
  assert.equal(page.comments.classList.contains('sg-sticky-comments'), true);
  assert.equal(page.commentHeading.child.textContent, 'Hide comments');
  assert.equal(page.commentHeading.child.getAttribute('aria-expanded'), 'true');
  assert.equal(page.commentHeading.child.getAttribute('aria-controls'), 'sg-comments-editor');
});

test('hides and restores the comments editor from its heading', () => {
  const page = fixture();
  run(page, '/courses/123/gradebook/speed_grader');

  page.commentHeading.child.click();
  assert.equal(page.content.classList.contains('sg-comments-collapsed'), true);
  assert.equal(page.commentHeading.child.textContent, 'Show comments');
  assert.equal(page.commentHeading.child.getAttribute('aria-expanded'), 'false');
  assert.equal(page.content.style.getPropertyValue('--sg-comments-height'), '0px');

  page.commentHeading.child.click();
  assert.equal(page.content.classList.contains('sg-comments-collapsed'), false);
  assert.equal(page.commentHeading.child.textContent, 'Hide comments');
  assert.equal(page.content.style.getPropertyValue('--sg-comments-height'), '40px');
});

test('leaves a viewed notice above the attachment block to scroll normally', () => {
  const page = fixture();
  page.viewedNotice.parentElement = page.metadata;
  page.files.querySelectorAll = () => [page.attachment];
  page.metadata.querySelectorAll = () => [page.viewedNotice];

  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.viewedNotice.classList.contains('sg-student-viewed-notice'), false);
  assert.equal(page.metadata.classList.contains('sg-student-viewed-notice'), false);
  assert.equal(page.attachment.classList.contains('sg-student-viewed-notice'), false);
});

test('shows the viewed notice before pinning and hides it only while files are pinned', () => {
  const page = fixture();
  let fileTop = 50;
  page.panel.scrollTop = 0;
  page.panel.getBoundingClientRect = () => ({ top: 0, left: 0, right: 500, height: 40 });
  page.files.getBoundingClientRect = () => ({ top: fileTop, left: 0, right: 500, height: 40 });

  run(page, '/courses/123/gradebook/speed_grader');
  assert.equal(page.panel.classList.contains('sg-files-stuck'), false);

  page.panel.scrollTop = 50;
  fileTop = 0;
  page.panel.dispatch('scroll');
  assert.equal(page.panel.classList.contains('sg-files-stuck'), true);

  page.panel.scrollTop = 0;
  fileTop = 50;
  page.panel.dispatch('scroll');
  assert.equal(page.panel.classList.contains('sg-files-stuck'), false);
});

test('extends sticky regions to the panel edge without changing the inset on reapply', () => {
  const page = fixture();
  let panelRight = 600;
  page.panel.getBoundingClientRect = () => ({ left: 100, right: panelRight, height: 40 });
  for (const region of [page.files, page.commentHeading, page.comments]) {
    region.getBoundingClientRect = () => ({
      left: 120 - (parseFloat(region.style.getPropertyValue('--sg-panel-inset')) || 0),
      right: 580 + (parseFloat(region.style.getPropertyValue('--sg-panel-right-inset')) || 0),
      height: 40,
    });
  }

  const observers = run(page, '/courses/123/gradebook/speed_grader');
  run(page, '/courses/123/gradebook/speed_grader');

  for (const region of [page.files, page.commentHeading, page.comments]) {
    assert.equal(region.style.getPropertyValue('--sg-panel-inset'), '20px');
    assert.equal(region.style.getPropertyValue('--sg-panel-right-inset'), '20px');
  }

  panelRight = 640;
  observers[0].callback();
  for (const region of [page.files, page.commentHeading, page.comments]) {
    assert.equal(region.style.getPropertyValue('--sg-panel-right-inset'), '60px');
  }
});

test('pins the attachment group when it is rendered as a div', () => {
  const page = fixture('DIV');
  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.content.classList.contains('sg-sticky-content'), true);
  assert.equal(page.files.classList.contains('sg-sticky-files'), true);
});

test('keeps comments sticky when there are no attachment links', () => {
  const page = fixture('SECTION', false, false);
  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.files.classList.contains('sg-sticky-files'), false);
  assert.equal(page.comments.classList.contains('sg-sticky-comments'), true);
});

test('pins comments when Canvas inserts another section after the heading', () => {
  const page = fixture('DIV', true);
  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.rubric.classList.contains('sg-sticky-rubric'), true);
  assert.equal(page.comments.classList.contains('sg-sticky-comments'), true);
});

test('pins the rubric section inside a nested assessment container', () => {
  const page = fixture('DIV');
  const layout = element();
  const rubricControl = element('SPAN');
  const rubricSection = element('SECTION');
  const rubricContent = element();

  layout.parentElement = page.content;
  rubricControl.parentElement = layout;
  rubricControl.nextElementSibling = rubricSection;
  page.rubricButton.parentElement = rubricControl;
  rubricSection.parentElement = layout;
  rubricSection.nextElementSibling = page.commentHeading;
  rubricContent.parentElement = rubricSection;
  page.commentHeading.parentElement = layout;
  page.comments.parentElement = layout;
  page.targets.set('[data-testid="enhanced-rubric-assessment-container"]', rubricContent);

  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.content.classList.contains('sg-sticky-content'), true);
  assert.equal(layout.classList.contains('sg-sticky-unclip'), true);
  assert.equal(rubricSection.classList.contains('sg-sticky-rubric'), true);
  assert.equal(page.commentHeading.classList.contains('sg-sticky-comment-heading'), true);
  assert.equal(page.comments.classList.contains('sg-sticky-comments'), true);
});

test('leaves the page alone when the editor is missing', () => {
  const page = fixture();
  page.targets.delete('[data-testid="submit-comment-button"]');
  run(page, '/courses/123/gradebook/speed_grader');

  assert.equal(page.content.classList.contains('sg-sticky-content'), false);
});

test('leaves other Canvas pages alone', () => {
  const page = fixture();
  run(page, '/courses/123/assignments/456');

  assert.equal(page.content.classList.contains('sg-sticky-content'), false);
});
