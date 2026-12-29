// Google Analytics 4 of the demo site, only the published site is counted
const measurementId = 'G-11M4109YYH';
const enabled = window.location.hostname === 'komarovalexander.github.io';

type Params = { [name: string]: unknown };

declare global {
    interface Window {
        dataLayer?: unknown[];
    }
}

// gtag.js handles only the arguments object, an array is ignored
/* eslint-disable prefer-arrow/prefer-arrow-functions, prefer-rest-params */
const gtag: (command: string, target: unknown, params?: Params) => void = function () {
    if (enabled) {
        (window.dataLayer = window.dataLayer || []).push(arguments);
    }
};
/* eslint-enable prefer-arrow/prefer-arrow-functions, prefer-rest-params */

let currentPage: string | undefined;

export const initializeGA = () => {
    if (!enabled) {
        return;
    }
    gtag('js', new Date());
    // the pages are sent by trackPage
    gtag('config', measurementId, { send_page_view: false });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);
};

// GA4 drops the part of the address after #, where the path of the demo is, so it is sent as a usual path:
// /ka-table/#/sorting-modes is /ka-table/sorting-modes in the reports. The query is kept for the utm parameters.
export const trackPage = (path: string, title: string) => {
    const { origin, pathname, search } = window.location;
    const page = `${origin}${pathname.replace(/\/[^/]*$/, '')}${path}${search}`;
    if (page === currentPage) {
        return;
    }
    // "set" applies them to the next events of the page too
    gtag('set', {
        page_location: page,
        page_referrer: currentPage ?? document.referrer,
        page_title: title,
    });
    gtag('event', 'page_view');
    currentPage = page;
};

export const trackEvent = (name: string, params: Params) => gtag('event', name, params);
