// IMPORTANT: Les scripts preload doivent utiliser CommonJS (require), pas ES6 (import)
const { contextBridge, ipcRenderer } = require('electron');

console.log('Preload script loading...');

// API à exposer
const electronAPI = {
  // Sauvegarder un fichier temporaire
  saveTempFile: async (fileBuffer, originalName) => {
    console.log('saveTempFile called');
    return await ipcRenderer.invoke('save-temp-file', fileBuffer, originalName);
  },

  // Nettoyer un fichier temporaire
  cleanupTempFile: async (filePath) => {
    console.log('cleanupTempFile called');
    return await ipcRenderer.invoke('cleanup-temp-file', filePath);
  },

  // Transcrire un fichier audio
  transcribeAudio: async (filePath, modelSize, progressCallback) => {
    console.log('transcribeAudio called with:', { filePath, modelSize });

    // S'abonner aux mises à jour de progression
    const progressListener = (event, progressData) => {
      console.log('Progress received:', progressData);
      if (progressCallback) {
        progressCallback(progressData);
      }
    };

    ipcRenderer.on('transcription-progress', progressListener);

    try {
      const result = await ipcRenderer.invoke('transcribe-audio', filePath, modelSize);
      console.log('Transcription result:', result);

      // Nettoyer le listener
      ipcRenderer.removeListener('transcription-progress', progressListener);

      return result;
    } catch (error) {
      console.error('Transcription error:', error);
      // Nettoyer le listener même en cas d'erreur
      ipcRenderer.removeListener('transcription-progress', progressListener);
      throw error;
    }
  },

  // Vérifier les dépendances Python
  checkDependencies: async () => {
    console.log('checkDependencies called');
    return await ipcRenderer.invoke('check-dependencies');
  },

  // Version pour debug
  getVersion: () => {
    console.log('getVersion called');
    return '1.0.0-debug';
  },
};

// Exposer les APIs de manière sécurisée au processus de rendu
try {
  contextBridge.exposeInMainWorld('electronAPI', electronAPI);
  console.log('electronAPI exposed successfully');

  // Double vérification - forcer l'exposition si nécessaire
  if (typeof window !== 'undefined' && !window.electronAPI) {
    console.log('Forcing electronAPI exposure...');
    window.electronAPI = electronAPI;
  }
} catch (error) {
  console.error('Error exposing electronAPI:', error);

  // Fallback : exposition directe sur window (moins sécurisé mais fonctionnel)
  if (typeof window !== 'undefined') {
    console.log('Using fallback window exposure...');
    window.electronAPI = electronAPI;
  }
}

// Vérification que l'API est bien exposée après le chargement du DOM
window.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded');
  console.log('electronAPI available:', !!window.electronAPI);
  console.log(
    'electronAPI methods:',
    window.electronAPI ? Object.keys(window.electronAPI) : 'none',
  );

  if (window.electronAPI && window.electronAPI.getVersion) {
    console.log('Test getVersion:', window.electronAPI.getVersion());
  }

  // Test supplémentaire pour le debugging
  if (!window.electronAPI) {
    console.error('CRITICAL: electronAPI not available after DOM loaded!');
    console.log('Available globals:', Object.keys(window));
  }
});
