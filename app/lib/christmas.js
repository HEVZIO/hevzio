/**
 * The Christmas look: snow, lights, trees, and dark mode unless someone picked light themselves.
 * It takes itself down at the end of December 31. To take it down sooner, set ON to false.
 */
const ON = true;
const ENDS = Date.parse('2027-01-01T00:00:00-06:00');

export const isChristmas = () => ON && Date.now() < ENDS;
