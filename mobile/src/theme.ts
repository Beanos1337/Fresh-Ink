export type Preference = 'light' | 'dark' | 'system';

export const light = {
  background: '#ffffff', surface: '#ffffff', field: '#f7f8fa', inset: '#f2f3f6',
  text: '#15171c', muted: '#6b7180', subtle: '#626877', summary: '#3a3f4a', body: '#2a2e36',
  line: '#eceef2', control: '#868b96', shadow: '#000000',
  accent: '#1f3fd1', soft: '#eef1fd', onAccent: '#ffffff', inverse: '#ffffff',
  nav: 'rgba(255,255,255,0.94)', navBorder: 'rgba(0,0,0,0.06)', active: 'rgba(31,63,209,0.10)',
};

export type Palette = typeof light;

export const dark: Palette = {
  background: '#101114', surface: '#1a1c22', field: '#1a1c22', inset: '#262933',
  text: '#f2f3f7', muted: '#a6adbd', subtle: '#a6adbd', summary: '#cdd2de', body: '#dde1ec',
  line: '#303440', control: '#767f94', shadow: '#000000',
  accent: '#8ca2ff', soft: '#202b50', onAccent: '#101114', inverse: '#101114',
  nav: 'rgba(26,28,34,0.96)', navBorder: '#303440', active: '#202b50',
};
