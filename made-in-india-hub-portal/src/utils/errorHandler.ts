export const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
  console.warn('Image failed to load:', e);
  e.currentTarget.style.display = 'none';
  e.currentTarget.parentElement?.classList.add('no-image');
};