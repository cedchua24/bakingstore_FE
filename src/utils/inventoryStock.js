const asNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const piecesPerPack = (product = {}) => Math.max(
  asNumber(product.quantity ?? product.pQuantity, 1),
  1
);

const pieceBalance = (product = {}) =>
  product.stock_pc
  ?? product.product_stock_pieces
  ?? product.current_stock_pc
  ?? product.available_pieces;

export const pieceStock = (product = {}) => {
  const pieces = pieceBalance(product);
  return pieces === null || pieces === undefined
    ? asNumber(product.stock, 0)
    : asNumber(pieces, 0);
};

export const packStock = (product = {}) => {
  if (pieceBalance(product) !== null && pieceBalance(product) !== undefined) {
    return Math.trunc(pieceStock(product) / piecesPerPack(product));
  }

  // Temporary compatibility for endpoints that do not return stock_pc yet.
  return asNumber(product.stock, 0);
};

export const availableStock = (product = {}, businessType = product.business_type) =>
  String(businessType || '').toUpperCase() === 'WHOLESALE'
    ? packStock(product)
    : pieceStock(product);

export const isOutOfStock = (product = {}) => pieceStock(product) <= 0;

export const stockForWarning = (product = {}) =>
  String(product.stock_warning_type || '').toUpperCase() === 'RETAIL'
    ? pieceStock(product)
    : packStock(product);

export const isLowStock = (product = {}) =>
  stockForWarning(product) <= asNumber(product.stock_warning, 0);
