// Build a Google Maps directions (turn-by-turn) deep link from a pasted place
// URL. Place URLs embed the pin as the LAST `!3d<lat>!4d<lng>` pair (earlier
// pairs are intermediate references like the city); the `@lat,lng` viewport
// center is a coarser fallback. If neither parses (e.g. shortened
// `maps.app.goo.gl` links), return the raw URL so the chip still works.
export function mapsCoordinates(
	raw: string | null | undefined,
): { lat: string; lng: string } | null {
	const url = raw?.trim();
	if (!url) return null;
	const match =
		[...url.matchAll(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/g)].at(-1) ??
		url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
	return match ? { lat: match[1], lng: match[2] } : null;
}

export function buildDirectionsUrl(raw: string | null | undefined): string | null {
	const url = raw?.trim();
	if (!url) return null;
	const coords = mapsCoordinates(url);
	return coords
		? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
		: /^https?:\/\//i.test(url)
			? url
			: null;
}
