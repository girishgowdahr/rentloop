// Haversine distance in kilometers between two [lng, lat] or {lat, lng} points
export const haversineDistanceKm = (lat1, lng1, lat2, lng2) => {
  if (
    [lat1, lng1, lat2, lng2].some(
      (v) => v === undefined || v === null || Number.isNaN(Number(v))
    )
  ) {
    return null;
  }

  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};
