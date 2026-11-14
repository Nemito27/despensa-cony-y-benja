// GitHub Pages utiliza la API alojada. En el propio servidor se usa el mismo origen.
window.DESPENSA_API = location.hostname.endsWith('github.io')
  ? 'https://la-despensa-cony-y-benja.featheryhelix16.chatgpt.site/api/' : '/api/';
