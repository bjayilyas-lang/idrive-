/* Business rules for the local iDrive demo. No browser dependency. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DriveCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DAY = 86400000;
  const OPTION_PRICES = Object.freeze({ optInsurance: 12, optDriver: 6, optSeat: 5, optGps: 4 });
  const ADMIN_ROUTES = Object.freeze(['admin', 'overview', 'planning', 'live', 'analytics', 'finance', 'fleetAdmin', 'dynamicPricing', 'intelligence', 'deliveryAdmin', 'passVerify','v6Desk']);
  function dateKey(d = new Date()) {
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  function parseDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const timestamp = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value ? timestamp : NaN;
  }
  function addDays(value, days) {
    const timestamp = parseDay(value);
    return Number.isFinite(timestamp) ? new Date(timestamp + days * DAY).toISOString().slice(0, 10) : '';
  }
  function rentalDays(start, end) {
    const days = (parseDay(end) - parseDay(start)) / DAY;
    return Number.isInteger(days) && days > 0 ? days : 0;
  }
  function quote(car, start, end, options = {}) {
    const days = rentalDays(start, end);
    if (!days || !car || car.onRequest || !Number.isFinite(car.price) || car.price <= 0) return null;
    const extra = Object.entries(OPTION_PRICES).reduce((sum, [key, price]) => sum + (options[key] === true ? price : 0), 0);
    return { days, extra, rental: car.price * days, options: extra * days, total: (car.price + extra) * days };
  }
  function hasConflict(records, carId, start, end, exceptId) {
    if (!rentalDays(start, end)) return false;
    return records.some(r => r.id !== exceptId && r.carId === carId && r.status !== 'Annulée' &&
      rentalDays(r.start, r.end) && start < r.end && r.start < end);
  }
  function canBook(car, city, start, end, records, exceptId, today = dateKey()) {
    if (!car) return 'Choisissez un véhicule.';
    if (!rentalDays(start, end)) return 'La date de retour doit être postérieure au départ.';
    if (start < today) return 'La date de départ ne peut pas être passée.';
    if (car.city !== city) return 'Ce véhicule ne se trouve pas dans cette ville.';
    if (car.onRequest) return 'Ce véhicule est proposé uniquement sur devis.';
    if (!car.available) return 'Ce véhicule est actuellement indisponible.';
    if (hasConflict(records, car.id, start, end, exceptId)) return 'Ce véhicule est déjà réservé sur cette période.';
    return '';
  }
  function readJSON(storage, key, fallback, validate = () => true) {
    try {
      const raw = storage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return validate(parsed) ? parsed : fallback;
    } catch { return fallback; }
  }
  function writeJSON(storage, key, value) {
    try { storage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
  function routeAllowed(role, route) {
    return (role === 'admin' || role === 'client') && (!ADMIN_ROUTES.includes(route) || role === 'admin') &&
      (route !== 'client' || role === 'client') && (route !== 'booking' || role === 'client');
  }
  function balance(records) {
    const cents = type => records.filter(t => t.type === type).reduce((sum, t) => sum + Math.round(t.amount * 100), 0);
    const income = cents('in'), expense = cents('out');
    return { income: income / 100, expense: expense / 100, net: (income - expense) / 100 };
  }
  return { OPTION_PRICES, ADMIN_ROUTES, dateKey, parseDay, addDays, rentalDays, quote, hasConflict, canBook, readJSON, writeJSON, routeAllowed, balance };
});
