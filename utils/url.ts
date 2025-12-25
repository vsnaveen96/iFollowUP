// Helper to expand short URLs
export const expandShortUrl = async (input: string): Promise<string> => {
    const urlMatch = input.match(/(https?:\/\/[^\s]+)/);
    const url = urlMatch ? urlMatch[0] : input;
    if (url.includes('google.com/maps') && !url.includes('goo.gl')) return url;
    try {
        const response = await fetch(`https://unshorten.me/json/${encodeURIComponent(url)}`);
        const data = await response.json();
        if (data.success && data.resolved_url) {
            return data.resolved_url;
        }
    } catch (e) {
        console.warn("Failed to expand URL via API", e);
    }
    return url;
};

export const extractCoordinatesFromUrl = (url: string): { lat?: number, lng?: number } => {
    if (!url) return {};
    try {
        const atRegex = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
        const atMatch = url.match(atRegex);
        if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };

        const pbRegex = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/;
        const pbMatch = url.match(pbRegex);
        if (pbMatch) return { lat: parseFloat(pbMatch[1]), lng: parseFloat(pbMatch[2]) };

        const qRegex = /(?:q|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/;
        const qMatch = url.match(qRegex);
        if (qMatch) return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
    } catch (e) {
        console.error("Error parsing gmap url", e);
    }
    return {};
};