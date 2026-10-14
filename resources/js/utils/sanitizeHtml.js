import DOMPurify from 'dompurify';

export const sanitizeHtml = (dirtyHtml) => {
    if (!dirtyHtml) return '';
    return DOMPurify.sanitize(dirtyHtml, {
        ALLOWED_TAGS: [
            'p', 'br', 'strong', 'em', 'u', 's', 'ul', 'ol', 'li',
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'blockquote', 'code', 'pre', 'a', 'img',
            'span', 'div', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
            'hr', 'b', 'i', 'sub', 'sup'
        ],
        ALLOWED_ATTR: [
            'href', 'src', 'alt', 'title', 'class', 'id', 'style',
            'target', 'rel', 'width', 'height'
        ],
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: true,
        RETURN_DOM: false,
        RETURN_DOM_FRAGMENT: false,
    });
};

export const sanitizeHtmlForDisplay = (dirtyHtml) => {
    if (!dirtyHtml) return '';
    return DOMPurify.sanitize(dirtyHtml, {
        ALLOWED_TAGS: [
            'p', 'br', 'strong', 'em', 'u', 's', 'ul', 'ol', 'li',
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'blockquote', 'code', 'pre', 'a', 'img',
            'span', 'div', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
            'hr', 'b', 'i', 'sub', 'sup'
        ],
        ALLOWED_ATTR: [
            'href', 'src', 'alt', 'title', 'class', 'id', 'style',
            'target', 'rel', 'width', 'height'
        ],
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: true,
        RETURN_DOM: false,
        RETURN_DOM_FRAGMENT: false,
    });
};

export const sanitizePaginationLabel = (label) => {
    if (!label) return '';
    return DOMPurify.sanitize(label, {
        ALLOWED_TAGS: ['span', 'a', 'b', 'strong', 'i', 'em'],
        ALLOWED_ATTR: ['class', 'rel', 'aria-label', 'aria-hidden'],
        KEEP_CONTENT: true,
    });
};

export default { sanitizeHtml, sanitizeHtmlForDisplay, sanitizePaginationLabel };