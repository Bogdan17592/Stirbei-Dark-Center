export const COWORK_EMAIL = 'mariana.stanciulescu@luxofficecenter.ro';
export const floorImages = ['coworking-staircase.jpg', 'coworking-floor3.jpg', 'coworking-floor4.jpg', 'coworking-ground-floor.jpg'] as const;
export const todayLocal = () => {
  const n = new Date();
  return new Date(n.getTime() - n.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
