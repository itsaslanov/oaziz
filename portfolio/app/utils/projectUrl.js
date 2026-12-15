"use client";

import { useSyncExternalStore } from "react";
import { PROJECT_QUERY_PARAM } from "./workSlug";

// The open project modal lives in the URL (?project=<slug>), so it can be
// shared, and Back / Forward close and reopen it. The language is kept in
// localStorage, so changing the URL never changes it. Used by the Work list
// and the featured project card; WorkComponent renders the modal.
const PROJECT_URL_CHANGE_EVENT = "project-url-change";
// Marks history entries this page pushed, so closing can step back instead
// of piling up entries.
const MODAL_HISTORY_FLAG = "projectModal";

// The button that opened the modal, so focus can return to it on close.
let lastTrigger = null;

function readProjectSlug() {
  return new URLSearchParams(window.location.search).get(PROJECT_QUERY_PARAM);
}

function subscribeToProjectSlug(onChange) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(PROJECT_URL_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(PROJECT_URL_CHANGE_EVENT, onChange);
  };
}

export function useProjectSlug() {
  return useSyncExternalStore(subscribeToProjectSlug, readProjectSlug, () => null);
}

export function getProjectTrigger() {
  return lastTrigger;
}

// Current URL with only the `project` param changed (other params and the
// hash are kept).
function projectUrl(slug) {
  const url = new URL(window.location.href);
  if (slug) {
    url.searchParams.set(PROJECT_QUERY_PARAM, slug);
  } else {
    url.searchParams.delete(PROJECT_QUERY_PARAM);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function openProjectInUrl(slug, trigger = null) {
  if (!slug || readProjectSlug() === slug) return;
  lastTrigger = trigger;
  window.history.pushState({ [MODAL_HISTORY_FLAG]: true }, "", projectUrl(slug));
  window.dispatchEvent(new Event(PROJECT_URL_CHANGE_EVENT));
}

// Move from one open project to another without adding a history entry,
// so closing still returns straight to the page.
export function switchProjectInUrl(slug) {
  if (!slug || readProjectSlug() === slug) return;
  window.history.replaceState(window.history.state, "", projectUrl(slug));
  window.dispatchEvent(new Event(PROJECT_URL_CHANGE_EVENT));
}

export function closeProjectInUrl() {
  if (!readProjectSlug()) return;

  // Opened from a card on this page: step back, so Forward reopens it.
  if (window.history.state?.[MODAL_HISTORY_FLAG]) {
    window.history.back();
    return;
  }

  // Opened from a shared link: drop the param without leaving the page.
  window.history.replaceState({}, "", projectUrl(null));
  window.dispatchEvent(new Event(PROJECT_URL_CHANGE_EVENT));
}

// Plain left-click opens the modal; modified or middle clicks follow the
// link's href as usual.
export function isPlainLeftClick(event) {
  return !(
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}
