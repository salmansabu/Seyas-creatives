'use strict';

const $ = id => document.getElementById(id);

const form = $('meta-form');
const output = $('output');
const results = $('results');
const status = $('status');

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function validURL(value) {
    if (!value.trim()) return '';

    const url = new URL(value.trim());

    if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username || url.password
    ) {
        throw Error('Enter a valid HTTP or HTTPS URL.');
    }

    return url.href;
}

function updateCounts() {
    $('title-count').textContent =
        Array.from($('page-title').value).length +
        ' characters';

    $('description-count').textContent =
        Array.from($('description').value).length +
        ' characters';
}

form.addEventListener('input', () => {
    updateCounts();
    results.hidden = true;
    output.value = '';
    status.textContent = '';
    status.classList.remove('error');
});

form.addEventListener('submit', event => {
    event.preventDefault();

    status.classList.remove('error');
    results.hidden = true;

    try {
        const title = $('page-title').value.trim();
        const description = $('description').value.trim();
        const canonical = validURL($('website-url').value);
        const image = validURL($('image-url').value);
        const robots = $('robots').value;

        if (!title || !description) {
            throw Error('Enter a page title and description.');
        }

        if (!['index,follow', 'noindex,follow',
            'noindex,nofollow'].includes(robots)) {
            throw Error('Invalid robots setting.');
        }

        const t = escapeHTML(title);
        const d = escapeHTML(description);

        const tags = [
            '<!-- Primary SEO Meta Tags -->',
            `<title>${t}</title>`,
            `<meta name="description" content="${d}">`,
            `<meta name="robots" content="${robots}">`
        ];

        if (canonical) {
            tags.push(
                `<link rel="canonical" href="${escapeHTML(canonical)}">`
            );
        }

        tags.push(
            '',
            '<!-- Open Graph -->',
            '<meta property="og:type" content="website">',
            `<meta property="og:title" content="${t}">`,
            `<meta property="og:description" content="${d}">`
        );

        if (canonical) {
            tags.push(
                `<meta property="og:url" content="${escapeHTML(canonical)}">`
            );
        }

        if (image) {
            tags.push(
                `<meta property="og:image" content="${escapeHTML(image)}">`
            );
        }

        tags.push(
            '',
            '<!-- X / Twitter Card -->',
            `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
            `<meta name="twitter:title" content="${t}">`,
            `<meta name="twitter:description" content="${d}">`
        );

        if (image) {
            tags.push(
                `<meta name="twitter:image" content="${escapeHTML(image)}">`
            );
        }

        output.value = tags.join('\n');
        results.hidden = false;

        status.textContent = robots.startsWith('noindex')
            ? 'Generated. Warning: noindex prevents search indexing.'
            : 'Meta tags generated successfully.';

    } catch (error) {
        status.textContent = error.message;
        status.classList.add('error');
    }
});

$('copy').addEventListener('click', async () => {
    if (!output.value) return;

    try {
        await navigator.clipboard.writeText(output.value);
        status.textContent = 'HTML copied successfully.';
    } catch {
        output.focus();
        output.select();
        status.textContent = 'Press Ctrl+C to copy the selected HTML.';
    }
});

$('download').addEventListener('click', () => {
    if (!output.value) return;

    const blob = new Blob([output.value], {
        type: 'text/html;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'seyas-meta-tags.html';

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

updateCounts();
