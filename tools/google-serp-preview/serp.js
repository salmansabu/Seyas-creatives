"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const get = id => document.getElementById(id);

    const form = get("serp-form");
    const siteName = get("site-name");
    const pageUrl = get("page-url");
    const pageTitle = get("page-title");
    const description = get("meta-description");
    const preview = get("serp-preview");
    const feedback = get("feedback");

    let device = "desktop";
    let feedbackTimer;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    function measure(text, font) {
        if (!ctx) return text.length * 8;
        ctx.font = font;
        return Math.ceil(ctx.measureText(text).width);
    }

    function parseUrl(value) {
        if (!value.trim()) return null;

        try {
            const text = value.trim();
            const url = new URL(
                /^[a-z][a-z0-9+.-]*:/i.test(text)
                    ? text
                    : "https://" + text
            );

            if (
                !["http:", "https:"].includes(url.protocol) ||
                !url.hostname ||
                url.username ||
                url.password
            ) return null;

            return url;
        } catch {
            return null;
        }
    }

    function count(text) {
        return Array.from(text).length;
    }

    function analyse(type, value, font, limit, minimum) {
        const length = count(value);
        const pixels = measure(value, font);
        const progress = get(type + "-progress");
        const status = get(type + "-status");

        get(type + "-count").textContent =
            length + " characters";

        get(type + "-pixels").textContent =
            pixels + " px";

        progress.max = limit;
        progress.value = Math.min(pixels, limit);

        progress.classList.remove("warning", "danger");
        status.className = "field-status";

        if (!value) {
            status.textContent =
                "Enter your " + type + ".";
        } else if (pixels > limit) {
            status.classList.add("danger");
            progress.classList.add("danger");
            status.textContent =
                "May be truncated in search results.";
        } else if (length < minimum) {
            status.classList.add("warning");
            progress.classList.add("warning");
            status.textContent =
                "Consider adding more relevant detail.";
        } else {
            status.classList.add("success");
            status.textContent =
                "Within the estimated length range.";
        }
    }

    function updatePreview() {
        const url = parseUrl(pageUrl.value);
        const invalidUrl = pageUrl.value.trim() && !url;

        get("preview-site-name").textContent =
            siteName.value.trim() ||
            (url ? url.hostname.replace(/^www\./, "") :
                "Your website");

        get("preview-url").textContent = invalidUrl
            ? "Enter a valid website URL"
            : url
                ? url.origin + url.pathname
                    .split("/")
                    .filter(Boolean)
                    .map(part => " › " + part)
                    .join("")
                : "https://example.com";

        pageUrl.setCustomValidity(
            invalidUrl ? "Enter a valid website URL." : ""
        );

        get("preview-title").textContent =
            pageTitle.value.trim() ||
            "Your page title appears here";

        get("preview-description").textContent =
            description.value.trim() ||
            "Start typing to see your search result preview.";

        analyse(
            "title",
            pageTitle.value.trim(),
            device === "mobile"
                ? "18px Arial" : "20px Arial",
            device === "mobile" ? 540 : 600,
            30
        );

        analyse(
            "description",
            description.value.trim(),
            "14px Arial",
            device === "mobile" ? 680 : 920,
            70
        );
    }

    function setDevice(value) {
        device = value;

        const mobile = value === "mobile";

        preview.classList.toggle("mobile", mobile);

        get("desktop-btn").classList.toggle(
            "active", !mobile
        );

        get("mobile-btn").classList.toggle(
            "active", mobile
        );

        get("desktop-btn").setAttribute(
            "aria-pressed", String(!mobile)
        );

        get("mobile-btn").setAttribute(
            "aria-pressed", String(mobile)
        );

        updatePreview();
    }

    function showFeedback(message, error = false) {
        clearTimeout(feedbackTimer);

        feedback.textContent = message;
        feedback.style.color = error
            ? "#b83a32" : "#28764b";

        feedbackTimer = setTimeout(() => {
            feedback.textContent = "";
        }, 4000);
    }

    get("desktop-btn").addEventListener("click", () => {
        setDevice("desktop");
    });

    get("mobile-btn").addEventListener("click", () => {
        setDevice("mobile");
    });

    get("copy-btn").addEventListener("click", async () => {
        const url = parseUrl(pageUrl.value);

        if (!pageTitle.value.trim() &&
            !description.value.trim()) {
            showFeedback("Enter your metadata first.", true);
            return;
        }

        if (pageUrl.value.trim() && !url) {
            showFeedback("Enter a valid website URL.", true);
            return;
        }

        const content = [
            "SEYAS Google SERP Preview",
            "",
            "Website: " + siteName.value.trim(),
            "URL: " + (url ? url.href : ""),
            "SEO Title: " + pageTitle.value.trim(),
            "Meta Description: " + description.value.trim(),
            "",
            "Device: " + device,
            "Title length: " + count(pageTitle.value.trim()),
            "Description length: " +
                count(description.value.trim())
        ].join("\n");

        try {
            await navigator.clipboard.writeText(content);
            showFeedback("Details copied successfully.");
        } catch {
            showFeedback(
                "Unable to copy. Please copy manually.",
                true
            );
        }
    });

    form.addEventListener("reset", () => {
        setTimeout(() => {
            setDevice("desktop");
            showFeedback("Preview reset successfully.");
        }, 0);
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
    });

    [siteName, pageUrl, pageTitle, description]
        .forEach(input => {
            input.addEventListener("input", updatePreview);
        });

    updatePreview();
});
