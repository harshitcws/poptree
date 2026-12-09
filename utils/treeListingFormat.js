const isPositive = (value) =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

export function formatTreeDiameter(listing) {
  if (isPositive(listing?.minDiameter) && isPositive(listing?.maxDiameter)) {
    return `${listing.minDiameter} - ${listing.maxDiameter} Inch`;
  }
  return isPositive(listing?.diameterInches)
    ? `${listing.diameterInches} Inch`
    : "Not provided";
}

export function formatTreePrice(listing) {
  if (isPositive(listing?.expectedAmount)) {
    return `Rs ${listing.expectedAmount.toLocaleString("en-IN")} total`;
  }
  // Never relabel a legacy per-quintal rate as the total sale amount.
  return isPositive(listing?.expectedRate)
    ? `Rs ${listing.expectedRate.toLocaleString("en-IN")}/Qtl`
    : "Not provided";
}
