"use strict";

function createRobots(groups, sitemapText) {
    const linesOf = text => [...new Set(text.split(/\r?\n/).map(s => s.trim()).filter(Boolean))];
    const warnings = [];
    const seen = new Set();
    let ruleCount = 0;
    const sections = groups.map((group, i) => {
        const agent = group.agent.trim();
        if (!/^(\*|[A-Za-z_-]+)$/.test(agent)) throw new Error("Group " + (i + 1) + ": enter a valid crawler token, such as Googlebot or * (letters, hyphens and underscores only).");
        if (seen.has(agent.toLowerCase())) throw new Error("Group " + (i + 1) + ": this crawler already has a group. Combine its rules.");
        seen.add(agent.toLowerCase());
        const blocked = linesOf(group.blocked);
        const allowed = linesOf(group.allowed);
        for (const path of [...blocked, ...allowed]) {
            if (!path.startsWith("/") || /[\s#\u0000-\u001f\u007f]/u.test(path)) {
                throw new Error("Group " + (i + 1) + ": each path must start with / and contain no spaces, comments or control characters. Encode literal spaces as %20.");
            }
        }
        if (blocked.some(path => path === "/" || path === "/*")) warnings.push("Review carefully: " + agent + " has a site-wide Disallow rule.");
        if (blocked.some(path => allowed.includes(path))) warnings.push("Conflicting Allow and Disallow rules for " + agent + ". Review the matching paths.");
        ruleCount += blocked.length + allowed.length;
        return ["User-agent: " + agent,
            ...blocked.map(path => "Disallow: " + path),
            ...allowed.map(path => "Allow: " + path),
            ...(!blocked.length && !allowed.length ? ["Disallow:"] : [])
        ].join("\n");
    });
    if (seen.size > 1 && seen.has("*")) warnings.push("Specific crawler groups do not inherit wildcard rules in Google's interpretation. Repeat any shared paths in each specific group.");
    const sitemaps = linesOf(sitemapText).map(text => {
        let url;
        try { url = new URL(text); } catch { throw new Error("Enter a complete HTTP or HTTPS sitemap URL."); }
        if (!/^https?:\/\//i.test(text) || !["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password || /[\s#\u0000-\u001f\u007f]/u.test(text)) {
            throw new Error("Use sitemap URLs with HTTP or HTTPS, no credentials, spaces or fragments.");
        }
        return "Sitemap: " + url.href;
    });
    const output = [...sections, ...(sitemaps.length ? [sitemaps.join("\n")] : [])].join("\n\n") + "\n";
    if (new TextEncoder().encode(output).length > 500 * 1024) throw new Error("The file exceeds 500 KiB. Remove unnecessary rules.");
    return { output, warnings, ruleCount };
}

if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => {
    const get = id => document.getElementById(id);
    const groups = get("groups");
    const form = get("robots-form");
    const output = get("output");
    const notice = get("notice");
    const feedback = get("feedback");
    let valid = false;
    const fields = () => [...groups.querySelectorAll(".crawler-group")];
    function generate() {
        feedback.textContent = "";
        feedback.style.color = "";
        try {
            const result = createRobots(fields().map(group => ({
                agent: group.querySelector(".agent").value,
                blocked: group.querySelector(".blocked").value,
                allowed: group.querySelector(".allowed").value
            })), get("sitemaps").value);
            output.value = result.output;
            get("rule-count").textContent = result.ruleCount + (result.ruleCount === 1 ? " path rule" : " path rules");
            notice.textContent = result.warnings.join(" ") || (result.ruleCount ? "Rules ready. Check them against your existing file." : "No paths restricted for the listed crawlers.");
            notice.className = "notice" + (result.warnings.length ? " warn" : "");
            valid = true;
        } catch (error) {
            output.value = "";
            get("rule-count").textContent = "";
            notice.textContent = error.message;
            notice.className = "notice error";
            valid = false;
        }
        get("copy").disabled = get("download").disabled = !valid;
        return valid;
    }
    function renumber() {
        const all = fields();
        all.forEach((group, i) => {
            group.querySelector("legend").textContent = "Crawler group " + (i + 1);
            const button = group.querySelector(".remove");
            button.disabled = all.length === 1;
            button.setAttribute("aria-label", "Remove crawler group " + (i + 1));
        });
        get("add-group").disabled = all.length >= 20;
    }
    function addGroup(agent = "", focus = true) {
        if (fields().length >= 20) return;
        const group = get("group-template").content.firstElementChild.cloneNode(true);
        group.querySelector(".agent").value = agent;
        group.querySelector(".remove").addEventListener("click", () => {
            group.remove(); renumber(); generate(); get("add-group").focus();
        });
        groups.append(group);
        renumber();
        generate();
        if (focus) group.querySelector(".agent").focus();
    }
    get("add-group").addEventListener("click", () => addGroup());
    form.addEventListener("input", generate);
    form.addEventListener("submit", event => {
        event.preventDefault();
        if (generate()) feedback.textContent = "Robots.txt generated successfully.";
    });
    get("reset").addEventListener("click", () => {
        groups.replaceChildren(); get("sitemaps").value = ""; addGroup("*", false);
        feedback.textContent = "Generator reset.";
    });
    get("copy").addEventListener("click", async () => {
        if (!valid) return;
        try {
            await navigator.clipboard.writeText(output.value);
            feedback.textContent = "Robots.txt copied.";
            feedback.style.color = "";
        } catch {
            output.focus(); output.select();
            feedback.textContent = "Text selected. Press Ctrl+C (or Command+C) to copy.";
        }
    });
    get("download").addEventListener("click", () => {
        if (!valid) return;
        const url = URL.createObjectURL(new Blob([output.value], { type: "text/plain;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url; a.download = "robots.txt";
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        feedback.textContent = "Robots.txt download started.";
    });
    addGroup("*", false);
});
