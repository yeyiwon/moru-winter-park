const icons={"bunny-ears": "<svg viewBox=\"0 0 24 24\"><path d=\"M4 19c0-4 16-4 16 0M6 16C1-1 10-2 10 15M14 15c0-17 9-16 4 1\"/></svg>", "cat-ears": "<svg viewBox=\"0 0 24 24\"><path d=\"m4 17-1-12 8 7h2l8-7-1 12M4 17c2-3 14-3 16 0\"/></svg>", "bear-ears": "<svg viewBox=\"0 0 24 24\"><path d=\"M4 17c-7-9 5-14 6-5m4 0c2-9 13-4 6 5M4 17c2-4 14-4 16 0\"/></svg>", "santa": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 17c1-8 8-14 13-12l3 3M6 17h12l-3-9\"/><rect x=\"3\" y=\"17\" width=\"17\" height=\"4\" rx=\"2\"/><circle cx=\"20\" cy=\"8\" r=\"2\"/></svg>", "beret": "<svg viewBox=\"0 0 24 24\"><path d=\"M3 14c-5-10 23-15 18-3-2 4-18 6-18 3Zm3 1v3q6 2 12-1v-3M12 4l1-3\"/></svg>", "earmuffs": "<svg viewBox=\"0 0 24 24\"><path d=\"m3 6 4 5 5-7 5 7 4-5-2 13H5ZM5 16h14\"/></svg>", "helmet": "<svg viewBox=\"0 0 32 24\"><circle cx=\"8\" cy=\"12\" r=\"2\"/><circle cx=\"24\" cy=\"12\" r=\"2\"/></svg>", "eyes-happy": "<svg viewBox=\"0 0 32 24\"><path d=\"M3 14q5-8 10 0M19 14q5-8 10 0\"/></svg>", "eyes-star": "<svg viewBox=\"0 0 32 24\"><path d=\"M8.39 6.27Q8.00 5.50 7.61 6.27L6.45 8.56Q6.06 9.33 5.21 9.46L2.67 9.86Q1.82 9.99 2.43 10.60L4.25 12.41Q4.86 13.02 4.73 13.87L4.32 16.41Q4.18 17.26 4.94 16.87L7.24 15.69Q8.00 15.30 8.76 15.69L11.06 16.87Q11.82 17.26 11.68 16.41L11.27 13.87Q11.14 13.02 11.75 12.41L13.57 10.60Q14.18 9.99 13.33 9.86L10.79 9.46Q9.94 9.33 9.55 8.56ZM24.39 6.27Q24.00 5.50 23.61 6.27L22.45 8.56Q22.06 9.33 21.21 9.46L18.67 9.86Q17.82 9.99 18.43 10.60L20.25 12.41Q20.86 13.02 20.73 13.87L20.32 16.41Q20.18 17.26 20.94 16.87L23.24 15.69Q24.00 15.30 24.76 15.69L27.06 16.87Q27.82 17.26 27.68 16.41L27.27 13.87Q27.14 13.02 27.75 12.41L29.57 10.60Q30.18 9.99 29.33 9.86L26.79 9.46Q25.94 9.33 25.55 8.56Z\" fill=\"#d5ad53\" stroke=\"none\"/></svg>", "eyes-heart": "<svg viewBox=\"0 0 32 24\"><path d=\"M8 19C6 18 1.4 14.4 1.4 10.7C1.4 6.4 5.6 5.2 8 8.6C10.4 5.2 14.6 6.4 14.6 10.7C14.6 14.4 10 18 8 19ZM24 19C22 18 17.4 14.4 17.4 10.7C17.4 6.4 21.6 5.2 24 8.6C26.4 5.2 30.6 6.4 30.6 10.7C30.6 14.4 26 18 24 19Z\" fill=\"#dc8195\" stroke=\"none\"/></svg>", "eyes-flat": "<svg viewBox=\"0 0 24 24\"><path d=\"M3 12h6m6 0h6\"/></svg>", "eyes-round": "<svg viewBox=\"0 0 24 24\"><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"12\" r=\"3\"/></svg>", "eyes-goofy": "<svg viewBox=\"0 0 32 24\"><path d=\"M8 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10ZM24 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10Z\" fill=\"#fff8ed\" stroke=\"none\"/><ellipse cx=\"8\" cy=\"12.5\" rx=\"2.8\" ry=\"3\" fill=\"#35434f\" stroke=\"none\"/><ellipse cx=\"24\" cy=\"12.5\" rx=\"2.8\" ry=\"3\" fill=\"#35434f\" stroke=\"none\"/></svg>", "eyes-sleepy": "<svg viewBox=\"0 0 24 24\"><path d=\"M2 10q4 6 8 0m4 0q4 6 8 0\"/></svg>", "star": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z\"/></svg>", "ribbon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 10 3 6v12l7-4m4-4 7-4v12l-7-4\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>", "sunglasses": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"8\" width=\"8\" height=\"8\" rx=\"3\"/><rect x=\"14\" y=\"8\" width=\"8\" height=\"8\" rx=\"3\"/><path d=\"M10 10h4M2 9 1 7m21 2 1-2\"/></svg>", "oval-sunglasses": "<svg viewBox=\"0 0 24 24\"><ellipse cx=\"6\" cy=\"12\" rx=\"5\" ry=\"3\"/><ellipse cx=\"18\" cy=\"12\" rx=\"5\" ry=\"3\"/><path d=\"M11 11h2\"/></svg>", "cat-eye-sunglasses": "<svg viewBox=\"0 0 24 24\"><path d=\"m2 8 8 3q0 8-6 3Zm20 0-8 3q0 8 6 3ZM10 11h4\"/></svg>", "soft-scarf": "<svg viewBox=\"0 0 24 24\"><path d=\"M6 5h12v5H6zM9 10v10h4V10m2 0v7h4V8M9 17h4\"/></svg>", "silver-glasses": "<svg viewBox=\"0 0 32 24\" fill=\"none\" stroke=\"currentColor\"><ellipse cx=\"8\" cy=\"12\" rx=\"6\" ry=\"5\"/><ellipse cx=\"24\" cy=\"12\" rx=\"6\" ry=\"5\"/><path d=\"M14 11q2-2 4 0M2 10 1 7m29 3 1-3\"/></svg>", "goggles": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\"><ellipse cx=\"6\" cy=\"12\" rx=\"5\" ry=\"4\"/><ellipse cx=\"18\" cy=\"12\" rx=\"5\" ry=\"4\"/><path d=\"M11 12h2\"/></svg>", "ski": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\"><path d=\"M7 3v16c0 3-4 3-4 0V3m17 0v16c0 3-4 3-4 0V3M3 13h4m9 0h4\"/></svg>", "board": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\"><rect x=\"7\" y=\"2\" width=\"10\" height=\"20\" rx=\"5\"/><path d=\"m8 8 8 2m-8 4 8 2\"/></svg>"};
const drawings={
 'glow-nose':'M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 'tree-star':'M12 2l2 6 6 1-5 4 1 6-4-3-4 3 1-6-5-4 6-1Z',
 'pine-cap':'M12 2 6 10h3l-5 6h5l-3 4h12l-3-4h5l-5-6h3ZM12 20v3',
 'witch-hat':'M3 20h18L15 6l-2-4-3 4-3 12M7 16h10',
 'moon-cap':'M3 20h18L15 6l-2-4-3 4-3 12M11 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
 'pumpkin-cap':'M12 7c-12-8-15 16 0 14 15 2 12-22 0-14Zm0 0V3l3-1M7 12l2-2 2 2m2 0 2-2 2 2M8 16q4 4 8 0',
 'ghost-cap':'M4 20V10a8 8 0 0 1 16 0v10l-4-2-4 2-4-2ZM9 9v3m6-3v3',
 'antlers':'M7 21V6L5 2m2 8L2 7V3m5 12 4-4M17 21V6l2-4m-2 8 5-3V3m-5 12-4-4',
 'earbuds':'M5 3a3 3 0 0 1 0 6H3V4Zm0 6v11H3V9M19 3a3 3 0 0 0 0 6h2V4Zm0 6v11h2V9',
 'headphones':'M3 13V10a9 9 0 0 1 18 0v3M3 12h4v9H3zm14 0h4v9h-4Z',
 'cat-headphones':'M3 13V9l1-7 5 5h6l5-5 1 7v4M3 12h4v9H3zm14 0h4v9h-4Z',

 'googly-glasses':'M11 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm12 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM11 11h2M6 12v2m12-4v2',
 'crown':'M3 7l4 4 5-7 5 7 4-4-2 13H5ZM5 17h14',
 'tail-cat':'M5 20c13 1 16-8 12-14-3-4-8-3-7 1s7 2 5 6-6 4-10 4',
 'tail-round':'M12 5a7 7 0 1 1 0 14 7 7 0 1 1 0-14Z',
 'eyes-serious':'M2 9h8v4a4 4 0 0 1-8 0V9Zm12 0h8v4a4 4 0 0 1-8 0V9ZM6 11v3m12-3v3',
 'basic-eyes':'M6 9a2 3 0 1 1 0 6 2 3 0 1 1 0-6Zm12 0a2 3 0 1 1 0 6 2 3 0 1 1 0-6Z',
 'none':'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18ZM6 18 18 6',
 'beanie':'M4 16V11a8 8 0 0 1 16 0v5M4 16h16v5H4zM8 5v11m4-13v13m4-11v11',
 'fur-hat':'M5 15V9a7 7 0 0 1 14 0v6M3 14h18v6H3zM7 20v2m10-2v2',
 'winter-cap':'M4 15V11a8 8 0 0 1 16 0v4M4 15h16l2 4H4z',
 'little-horns':'M5 19C1 12 6 8 6 3c5 6 3 10 3 16m6 0c0-6-2-10 3-16 0 5 5 9 1 16',
 'winter-flower':'M12 3v18M4 7l16 10M4 17 20 7M9 5l3 3 3-3M9 19l3-3 3 3',
 'heart-glasses':'M12 10C9 3 2 6 2 10s5 7 5 7 5-4 5-7Zm0 0c3-7 10-4 10 0s-5 7-5 7-5-4-5-7Z',
 'star-glasses':'M11 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm12 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM11 11h2M20 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1Z',
 'neck-ribbon':'M10 10 3 6v12l7-4m4-4 7-4v12l-7-4M10 10h4v4h-4zM10 14l-2 7m6-7 2 7',
 'bow-tie':'M10 9 3 5v14l7-4m4-6 7-4v14l-7-4M10 9h4v6h-4z',
 'bell':'M4 3q8 9 16 0M8 13a4 4 0 0 1 8 0l2 6H6l2-6Zm2 8h4M12 7v3',
 'winter-cape':'M8 4h8l6 15q-10 6-20 0L8 4Zm0 0q4 7 8 0M12 8v12',
 'snow-pendant':'M4 3q8 8 16 0M12 8v14m-6-3 12-6m-12 0 12 6',
 'eyes-oval':'M5 8a2 4 0 1 1 0 8 2 4 0 1 1 0-8Zm14 0a2 4 0 1 1 0 8 2 4 0 1 1 0-8Z',
 'eyes-sparkle':'M6 6l2 4 3 2-3 2-2 4-2-4-3-2 3-2ZM18 6l2 4 3 2-3 2-2 4-2-4-3-2 3-2Z',
 'eyes-playful':'M2 10l7 3-7 3M18 9a3 4 0 1 1 0 8 3 4 0 1 1 0-8Z',
 'eyes-gentle':'M6 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6Zm12 0a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
 'eyes-droopy':'M2 10q6-2 8 5M14 15q2-7 8-5',
};
icons.helmet='<svg viewBox="0 0 24 24"><path d="M4 15V11a8 8 0 0 1 16 0v7h-4v-5H8v5H4ZM8 6v3m4-5v5m4-3v3"/></svg>';
icons.earmuffs='<svg viewBox="0 0 24 24"><path d="M4 13V10a8 8 0 0 1 16 0v3"/><rect x="2" y="11" width="5" height="10" rx="2.5"/><rect x="17" y="11" width="5" height="10" rx="2.5"/></svg>';
icons.star='<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.1 6.3-5.5-3-5.5 3 1.1-6.3L3 9.6l6.3-.8Z" fill="#d8b56c" stroke="#ead9ae"/></svg>';
icons.ribbon='<svg viewBox="0 0 24 24"><path d="M10 11C3 2 1 10 4 15q2 2 6-2m4-2c7-9 9-1 6 4q-2 2-6-2M10 14l-3 7 4-2m3-5 3 7-4-2" fill="#d4a3b4"/><rect x="10" y="10" width="4" height="5" rx="1.5" fill="#eed2dc"/></svg>';
icons['dino-hood']='<svg viewBox="0 0 24 24"><path d="M4 20V12a8 8 0 0 1 16 0v8Z" fill="#a9c1a6" stroke="#7f9c80"/><path d="M7 20v-6a5 5 0 0 1 10 0v6Z" fill="#f4eee5" stroke="none"/><path d="m7.5 12 1.2 2 1.2-2 1.1 2 1-2 1 2 1.1-2 1.2 2 1.2-2" fill="#fff" stroke="#fff" stroke-width=".6"/><path d="m9 4.6 1.4-2.4 1.2 2M12.4 4l1.5-2.2 1 2.6" fill="#f3e6bd" stroke="#e3d3a0" stroke-width=".7"/></svg>';
export function wardrobeIcon(id){return icons[id]||`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${drawings[id]||'M5 12h14'}"/></svg>`;}

import {collection} from './knit.js';
const knitLines={
 cherry:'M11 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM21 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM7 12Q11 9 13 3Q14 9 17 12M13 4Q9 1 5 5Q9 8 13 4',
 bloom:'M12 7C6-3 1 8 8 10C-3 9 2 21 9 15C3 24 17 24 15 15C23 21 26 8 16 10C23 3 13-2 12 7ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 starry:'M13 3A9 9 0 1 0 21 15Q10 18 13 3ZM18 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M21 13l-4 2 1 4M3 13l4 2-1 4M21 11l-4-2 1-4',
 kitty:'M4 12V4l5 3q3-1 6 0l5-3v8q2 9-8 9t-8-9M8 13v1m8-1v1m-6 2q1 1 2 0 1 1 2 0',
 bandit:'M5 16Q1 2 12 2t7 14M6 12q0-5 6-5t6 5q0 5-6 5t-6-5M12 18q-9-2-6 3 3 1 6-3 9-2 6 3-3 1-6-3',
 felt:'M3 15C0 11 6 6 13 6S23 11 21 14Q19 17 4 16ZM5 16l1 3h12l1-3M12 6l1-3',
 hood:'M4 13C4 6 7 3 12 3S20 6 20 13Q20 21 12 21T4 13ZM6.5 13a5.5 5 0 1 0 11 0a5.5 5 0 1 0-11 0M10 18l-1 4m5-4 1 4',
 pom:'M4 16Q4 7 12 7T20 16M4 16h16v5H4zM10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 17v3m4-3v3m4-3v3',
 beanie:'M4 15V11a8 8 0 0 1 16 0v4M3 14h18v6H3zM7 15v4m3-4v4m4-4v4m3-4v4M8 6v7m4-9v9m4-7v7',
 trapper:'M5 12V9a7 7 0 0 1 14 0v3M4 9h16v5H4zM4 14v5q0 3 3 3t2-3v-5M20 14v5q0 3-3 3t-2-3v-5',
 bucket:'M7 5h10l2 9H5ZM5 14Q1 17 2 19q10 3 20 0 1-2-3-5M6 11h12',
 band:'M3 10q9-6 18 0v6q-9-6-18 0ZM7 9v5m5-7v5m5-3v5',
 muff:'M5 12V10a7 7 0 0 1 14 0v2M7 11a3 5 0 1 1 0 9 3 5 0 1 1 0-9ZM17 11a3 5 0 1 1 0 9 3 5 0 1 1 0-9Z',
 wrap:'M3 7q9 5 18 0v5q-9 5-18 0ZM7 14v8h4v-7M7 19h4M7 22v1m2-1v1m2-1v1',
 cowl:'M4 6q8 4 16 0l1 9q-9 6-18 0ZM8 8v10m4-9v11m4-12v10',
 puffer:'M8 3h8l5 4v9l-3 1v5H6v-5l-3-1V7ZM12 3v19M6 9h12M6 13h12M6 17h12',
 knitwear:'M8 3q4 3 8 0l5 4-1 9-3-1v7H7v-7l-3 1-1-9ZM7 19h10M10 8q4 2 0 4 4 2 0 4M14 8q-4 2 0 4-4 2 0 4',
 cape:'M8 4h8l5 16q-9 4-18 0ZM8 4q4 5 8 0M12 7v14',
 velvet:'M10 11Q1 2 2 11t8 2m4-2q9-9 8 0t-8 2M10 10h4v4h-4ZM10 14l-3 7m7-7 3 7'
};
for(const [id,[,style]] of Object.entries(collection))if(knitLines[style])drawings[id]=knitLines[style];
for(const tone of ['rose','ice','ember'])icons['goggles-'+tone]=icons.goggles;
