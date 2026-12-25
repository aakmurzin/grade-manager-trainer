/** Room for one thing at a time; the same as in globals.css. A phone on its side shows two columns. */
export const isPhone = () => window.matchMedia('(max-width: 860px) and (min-height: 501px), (max-width: 860px) and (orientation: portrait)').matches;
