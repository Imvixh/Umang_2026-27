"use client";

import { useEffect } from "react";
import "./image-protection.css";

/**
 * ImageProtection — public-site image download deterrent.
 *
 * Baseline (every public page):
 *  - right-click / context menu on any <img> is blocked, so the browser
 *    never offers "Save image as" for a site photo;
 *  - image dragging is disabled (dragstart blocked + draggable=false);
 *  - CSS (image-protection.css) makes images unselectable, undraggable and
 *    blocks the iOS long-press save sheet (-webkit-touch-callout: none).
 *
 * Person photos (faculty, coordinators, developer, Our Team, college
 * cards) additionally get a transparent shield layer over the photo, so a
 * right-click lands on the blank shield instead of the image itself.
 *
 * This only deters casual saving — it cannot stop screenshots or
 * developer-tools extraction. Admin pages are NOT affected (this component
 * is mounted only in the public (site) layout).
 */

const SHIELD_WRAPPERS =
  ".principal-photo, .shc-photo, .dev-photo, .team-photo, .car-card .ph";

function shieldify(root: ParentNode) {
  root.querySelectorAll(SHIELD_WRAPPERS).forEach((wrap) => {
    if (wrap.querySelector(":scope > .img-shield")) return;
    if (!wrap.querySelector("img")) return;
    const shield = document.createElement("span");
    shield.className = "img-shield";
    shield.setAttribute("aria-hidden", "true");
    wrap.appendChild(shield);
  });
}

function hardenImages(root: ParentNode) {
  root.querySelectorAll("img").forEach((img) => {
    if (!img.hasAttribute("draggable")) img.setAttribute("draggable", "false");
  });
}

export default function ImageProtection() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || typeof t.closest !== "function") return;
      if (t.tagName === "IMG" || t.closest(".img-shield")) {
        e.preventDefault();
      }
    };
    const onDragStart = (e: DragEvent) => {
      const t = e.target as Element | null;
      if (t && t.tagName === "IMG") e.preventDefault();
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);

    shieldify(document);
    hardenImages(document);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node instanceof Element) {
            shieldify(node);
            hardenImages(node);
            if (node.tagName === "IMG") {
              node.setAttribute("draggable", "false");
            }
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      observer.disconnect();
    };
  }, []);

  return null;
}
