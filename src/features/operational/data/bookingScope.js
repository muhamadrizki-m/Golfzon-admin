// A null filter is reserved for staff with an explicit cross-outlet grant.
export function fixedBookingOutlet(user) {
  if (user?.all_booking_outlets === true) return null;
  return user?.outlet?.nama || "Akses booking belum diatur";
}
