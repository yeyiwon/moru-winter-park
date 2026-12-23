// One hand for every sign on the guide map: single ink, open shapes, drawn from the buildings themselves.
const drawings={
 park:'<path d="M5 20v-7l2.5-4 2.5 4v2h4v-2l2.5-4 2.5 4v7M10 11V7l2-4 2 4v4M10.5 20v-2.5a1.5 1.5 0 0 1 3 0V20M4 20h16"/>',
 onsen:'<path d="M4 14c0 4 3.5 6 8 6s8-2 8-6M4 14c2.5 1.800 13.5 1.800 16 0M8.5 10.5c-1.800-2 1.300-3-.3-5.5M12.200 10.5c-1.800-2 1.300-3-.3-5.5M15.900 10.5c-1.800-2 1.300-3-.3-5.5"/>',
 tree:'<path d="M12 3 8.5 8h1.700L7 12.5h2L5 18h14l-4-5.5h2L13.800 8h1.700ZM12 18v3"/>',
 quiz:'<path d="M5 17v-3a7 7 0 0 1 14 0v3M4 17h16v3H4ZM12 7c-3 2-3.5 6-3.5 10M12 7c3 2 3.5 6 3.5 10M12 7V4"/>',
 lift:'<path d="M4 4h16M12 4v5M7 9h10v7H7ZM7 13h10M9.5 16v3.5M14.5 16v3.5"/>',
 gondola:'<path d="M4 4h16M12 4v4M6 11a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4ZM6 14h12M12 8v6"/>',
 ski:'<path d="m3 19 6.5-11 3.5 5.5 2-3 6 8.5M7.300 11.800l2.200 1.400 2-1.600"/>',
 hut:'<path d="M3 12.500 12 5l9 7.500M6 10.500V20h12v-9.500M10 20v-5h4v5M15.500 7.500V4.500"/>',
 view:'<path d="m2.500 20 6-7.500 3.500 4 3-3.500 6.500 7M12 2.500l1.200 3.300 3.300 1.200-3.300 1.200L12 11.500l-1.200-3.300L7.500 7l3.300-1.200Z"/>',
 summit:'<path d="m2.5 20 8-11 4 5.5 2-2.5 5 8ZM10.5 9V3l5 2-5 2"/>'
};
export function mapIcon(id){return `<svg viewBox="0 0 24 24" aria-hidden="true">${drawings[id]||drawings.park}</svg>`;}
