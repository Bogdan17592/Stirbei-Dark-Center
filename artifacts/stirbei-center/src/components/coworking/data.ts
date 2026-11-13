export const COWORK_EMAIL = 'mariana.stanciulescu@luxofficecenter.ro';
export const floorImages = ['coworking-staircase.jpg', 'coworking-floor5.jpg', 'coworking-floor6.jpg', 'coworking-ground-floor.jpg'] as const;
export const todayLocal = () => {
  const n = new Date();
  return new Date(n.getTime() - n.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
