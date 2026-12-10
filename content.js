(() => {
  "use strict";

  if (!/^\/courses\/\d+\/gradebook\/speed_grader\/?$/.test(location.pathname)) {
    return;
  }

  const panelSelector = '[data-testid="speedgrader-grading-panel"]';
  let scheduled = false;
  let observedComments = null;
  let resizeObserver = null;
  let observedPanel = null;
  let panelResizeObserver = null;
  let observedContent = null;
  let observedCommentBoundary = null;
  let activeFiles = null;
  let nextHistoryId = 0;
  let historyCollapsed = true;
  let editorCollapsed = false;

  function directChildOf(element, parent) {
    while (element && element.parentElement !== parent) {
      element = element.parentElement;
    }
    return element && element.parentElement === parent ? element : null;
  }

  function isInside(element, ancestor) {
    while (element) {
      if (element === ancestor) return true;
      element = element.parentElement;
    }
    return false;
  }

  function commonAncestor(elements, boundary) {
    let candidate = elements[0];
    while (candidate && isInside(candidate, boundary)) {
      if (elements.every((element) => isInside(element, candidate))) {
        return candidate;
      }
      candidate = candidate.parentElement;
    }
    return null;
  }

  function clearStickyBlockers(element, scrollPane) {
    for (let ancestor = element.parentElement; ancestor && ancestor !== scrollPane; ancestor = ancestor.parentElement) {
      ancestor.classList.add('sg-sticky-unclip');
    }
  }

  function extendToPanelEdge(element, panel) {
    const panelRect = panel.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    const previousLeft = parseFloat(element.style.getPropertyValue('--sg-panel-inset')) || 0;
    const previousRight = parseFloat(element.style.getPropertyValue('--sg-panel-right-inset')) || 0;
    const left = Math.max(0, elementRect.left - panelRect.left + previousLeft);
    const right = Math.max(0, panelRect.right - elementRect.right + previousRight);
    element.style.setProperty('--sg-panel-inset', `${left}px`);
    element.style.setProperty('--sg-panel-right-inset', `${right}px`);
  }

  function markStudentViewedNotice(files) {
    if (!files) return;
    for (const element of [files, ...files.querySelectorAll('*')]) {
      if (!/^Student Viewed\b/i.test(element.textContent?.trim() || '')) continue;
      if (element.querySelector('[data-testid^="submission-attachment-link-"]')) continue;
      element.classList.add('sg-student-viewed-notice');
      return;
    }
  }

  function updateFileStickyState() {
    if (!observedPanel) return;
    const isSticky = activeFiles && getComputedStyle(activeFiles).position === 'sticky';
    const panelTop = observedPanel.getBoundingClientRect().top + observedPanel.clientTop;
    const isPinned = isSticky && observedPanel.scrollTop > 0 && activeFiles.getBoundingClientRect().top <= panelTop;
    observedPanel.classList.toggle('sg-files-stuck', Boolean(isPinned));
  }

  function updateCommentFlowState() {
    if (!observedPanel || !observedContent || !observedCommentBoundary) return;
    const inFlow = observedCommentBoundary.getBoundingClientRect().bottom <= observedPanel.getBoundingClientRect().bottom;
    if (observedContent.classList.contains('sg-comments-in-flow') === inFlow) return;
    observedContent.classList.toggle('sg-comments-in-flow', inFlow);
    updateOffsets();
  }

  function updateScrollState() {
    updateFileStickyState();
    updateCommentFlowState();
  }

  function updateOffsets() {
    const content = document.querySelector('.sg-sticky-content');
    const comments = content?.querySelector('.sg-sticky-comments');
    if (!content || !comments) return;

    content.style.setProperty('--sg-comments-height', editorCollapsed ? '0px' : `${comments.getBoundingClientRect().height}px`);
  }

  function addCommentsToggles(heading, commentsLabel, comments, content) {
    comments.id = 'sg-comments-editor';
    const title = directChildOf(commentsLabel, heading);
    let controls = heading.querySelector('.sg-comments-controls');
    if (!controls) {
      controls = document.createElement('div');
      controls.classList.add('sg-comments-controls');
      heading.appendChild(controls);
    }

    const history = [];
    for (const child of heading.children) {
      child.classList.toggle('sg-comments-title', child === title);
      child.classList.toggle('sg-comment-history', child !== title && child !== controls);
      if (child === title || child === controls) continue;
      if (!child.id) child.id = `sg-comment-history-${nextHistoryId++}`;
      history.push(child);
    }

    function toggleButton(className) {
      let button = controls.querySelector(`.${className}`);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.classList.add('sg-comments-toggle', className);
        controls.appendChild(button);
      }
      return button;
    }

    const historyToggle = toggleButton('sg-comment-history-toggle');
    const editorToggle = toggleButton('sg-comment-editor-toggle');
    if (history.length) historyToggle.setAttribute('aria-controls', history.map((child) => child.id).join(' '));
    else historyToggle.removeAttribute('aria-controls');
    editorToggle.setAttribute('aria-controls', comments.id);

    function sync() {
      content.classList.toggle('sg-comment-history-collapsed', historyCollapsed);
      content.classList.toggle('sg-comment-editor-collapsed', editorCollapsed);
      historyToggle.textContent = historyCollapsed ? 'Show past comments' : 'Hide past comments';
      historyToggle.setAttribute('aria-expanded', String(!historyCollapsed));
      editorToggle.textContent = editorCollapsed ? 'Show comment box' : 'Hide comment box';
      editorToggle.setAttribute('aria-expanded', String(!editorCollapsed));
      updateOffsets();
    }

    historyToggle.onclick = () => {
      historyCollapsed = !historyCollapsed;
      sync();
    };
    editorToggle.onclick = () => {
      editorCollapsed = !editorCollapsed;
      sync();
    };
    sync();
  }

  function applyLayout() {
    scheduled = false;

    const panel = document.querySelector(panelSelector);
    const assessment = panel?.querySelector('#assessment');
    const content = assessment?.firstElementChild;
    const rubricButton = content?.querySelector('[data-testid="view-rubric-button"]');
    const commentsLabel = content?.querySelector('[data-testid="comments-label"]');
    const commentInput = content?.querySelector('[data-testid="assignment-comment-input"]');
    const submitComment = content?.querySelector('[data-testid="submit-comment-button"]');
    const rubricContent = content?.querySelector('[data-testid="enhanced-rubric-assessment-container"]');
    const attachmentLinks = content ? [...content.querySelectorAll('[data-testid^="submission-attachment-link-"]')] : [];

    if (!panel || !content || !rubricButton || !commentsLabel || !commentInput || !submitComment) {
      return;
    }

    const layout = commonAncestor([rubricButton, commentsLabel, commentInput], content);
    const rubric = layout && directChildOf(rubricContent || rubricButton, layout);
    const commentHeading = layout && directChildOf(commentsLabel, layout);
    const comments = layout && directChildOf(commentInput, layout);
    let files = attachmentLinks.length ? commonAncestor(attachmentLinks, content) : null;
    while (files?.parentElement && !isInside(rubricButton, files.parentElement)) {
      files = files.parentElement;
    }

    if (!layout || !rubric || !commentHeading || !comments || rubric === comments || !isInside(submitComment, comments)) {
      return;
    }

    content.classList.add('sg-sticky-content');
    if (activeFiles && activeFiles !== files) activeFiles.classList.remove('sg-sticky-files');
    if (files) files.classList.add('sg-sticky-files');
    markStudentViewedNotice(files);
    activeFiles = files;
    rubric.classList.add('sg-sticky-rubric');
    commentHeading.classList.add('sg-sticky-comment-heading');
    comments.classList.add('sg-sticky-comments');
    addCommentsToggles(commentHeading, commentsLabel, comments, content);
    for (const element of [files, commentHeading, comments]) {
      if (!element) continue;
      clearStickyBlockers(element, panel);
      extendToPanelEdge(element, panel);
    }

    if (observedPanel !== panel) {
      observedPanel?.removeEventListener('scroll', updateScrollState);
      panelResizeObserver?.disconnect();
      panelResizeObserver = new ResizeObserver(scheduleLayout);
      panelResizeObserver.observe(panel);
      panel.addEventListener('scroll', updateScrollState, { passive: true });
      observedPanel = panel;
    }
    observedContent = content;
    observedCommentBoundary = commentHeading.previousElementSibling || rubric;

    if (observedComments !== comments) {
      resizeObserver?.disconnect();
      resizeObserver = new ResizeObserver(updateOffsets);
      resizeObserver.observe(comments);
      observedComments = comments;
    }
    updateOffsets();
    updateScrollState();
  }

  function scheduleLayout() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(applyLayout);
    }
  }

  const observer = new MutationObserver(scheduleLayout);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  scheduleLayout();
})();
