/**
 * Démarre la transcription d'un fichier audio
 * @param {File} audioFile - Le fichier audio à transcrire
 * @param {string} modelSize - Taille du modèle Whisper ('tiny', 'base', 'small', 'medium', 'large')
 * @param {Function} onProgress - Callback pour les mises à jour de progression
 * @param {Function} onStep - Callback pour les changements d'étape
 * @returns {Promise<Object>} Résultat de la transcription
 */
export const transcribeAudio = async (audioFile, modelSize = 'base', onProgress, onStep) => {
  if (!audioFile) {
    throw new Error('Aucun fichier audio fourni');
  }

  // Vérifier si l'API Electron est disponible
  if (!window.electronAPI) {
    throw new Error(
      "L'API Electron n'est pas disponible. Vérifiez que le preload est correctement configuré.",
    );
  }

  // Validation du modèle
  const validModels = ['tiny', 'base', 'small', 'medium', 'large'];
  if (!validModels.includes(modelSize)) {
    throw new Error(`Modèle invalide. Utilisez: ${validModels.join(', ')}`);
  }

  // Validation du format de fichier
  const supportedFormats = ['.mp3', '.wav', '.m4a', '.flac', '.ogg', '.mp4', '.avi'];
  const fileExtension = '.' + audioFile.name.split('.').pop().toLowerCase();

  if (!supportedFormats.includes(fileExtension)) {
    throw new Error(`Format non supporté. Formats acceptés: ${supportedFormats.join(', ')}`);
  }

  try {
    return await transcribeViaElectron(audioFile, modelSize, onProgress, onStep);
  } catch (error) {
    console.error('Erreur de transcription:', error);
    throw new Error(`Erreur de transcription: ${error.message}`);
  }
};

const transcribeViaElectron = async (audioFile, modelSize, onProgress, onStep) => {
  // Lire le fichier comme ArrayBuffer pour l'envoyer à Electron
  const fileBuffer = await audioFile.arrayBuffer();

  // Sauvegarder le fichier temporairement
  const tempResult = await window.electronAPI.saveTempFile(fileBuffer, audioFile.name);

  if (!tempResult.success) {
    throw new Error(`Impossible de sauvegarder le fichier temporaire: ${tempResult.error}`);
  }

  const tempFilePath = tempResult.filePath;

  onStep('loading');
  onProgress(10);

  try {
    // Lancer la transcription Python
    const result = await window.electronAPI.transcribeAudio(
      tempFilePath,
      modelSize,
      (progressData) => {
        onProgress(progressData.progress);
        onStep(progressData.step);
      },
    );

    // Nettoyer le fichier temporaire
    await window.electronAPI.cleanupTempFile(tempFilePath);

    // Vérifier si la transcription a réussi
    if (!result.success) {
      throw new Error(result.error || 'Erreur de transcription inconnue');
    }

    return {
      success: true,
      text: result.text,
      language: result.language || 'fr',
      processingTime: result.processingTime,
      modelUsed: modelSize,
    };
  } catch (error) {
    try {
      await window.electronAPI.cleanupTempFile(tempFilePath);
    } catch (cleanupError) {
      console.warn('Erreur lors du nettoyage:', cleanupError);
    }
    throw error;
  }
};

/**
 * Valide les paramètres de transcription
 */
export const validateTranscriptionParams = (audioFile, modelSize) => {
  const errors = [];

  if (!audioFile) {
    errors.push('Aucun fichier audio sélectionné');
  }

  if (audioFile && audioFile.size === 0) {
    errors.push('Le fichier audio est vide');
  }

  if (audioFile && audioFile.size > 2 * 1024 * 1024 * 1024) {
    // 2GB limit
    errors.push('Le fichier audio est trop volumineux (limite: 2GB)');
  }

  const validModels = ['tiny', 'base', 'small', 'medium', 'large'];
  if (!validModels.includes(modelSize)) {
    errors.push(`Modèle invalide. Modèles disponibles: ${validModels.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Vérifie si l'environnement Electron est correctement configuré
 */
export const checkElectronEnvironment = () => {
  return {
    isElectron: !!window.electronAPI,
    hasTranscriptionAPI: !!(window.electronAPI && window.electronAPI.transcribeAudio),
    hasTempFileAPI: !!(window.electronAPI && window.electronAPI.saveTempFile),
    hasCleanupAPI: !!(window.electronAPI && window.electronAPI.cleanupTempFile),
  };
};

/**
 * Estime le temps de transcription
 */
export const estimateTranscriptionTime = (audioFile, modelSize) => {
  if (!audioFile) return null;

  // Estimation basée sur la taille du fichier et le modèle
  const fileSizeMB = audioFile.size / (1024 * 1024);

  const modelMultipliers = {
    tiny: 0.1,
    base: 0.2,
    small: 0.5,
    medium: 1.0,
    large: 2.0,
  };

  const baseTimePerMB = 30; // 30 secondes par MB en moyenne
  const multiplier = modelMultipliers[modelSize] || 1;

  return Math.ceil(fileSizeMB * baseTimePerMB * multiplier);
};

/**
 * Formate le temps en chaîne lisible
 */
export const formatDuration = (seconds) => {
  if (!seconds || seconds < 0) return '0s';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
};

/**
 * Obtient les informations sur les modèles disponibles
 */
export const getModelInfo = () => {
  return {
    tiny: {
      name: 'Tiny',
      size: '39 MB',
      speed: 'Ultra rapide',
      accuracy: 'Basique',
      description: 'Idéal pour des transcriptions rapides de bonne qualité audio',
    },
    base: {
      name: 'Base',
      size: '142 MB',
      speed: 'Rapide',
      accuracy: 'Bonne',
      description: 'Équilibre optimal entre vitesse et précision',
    },
    small: {
      name: 'Small',
      size: '466 MB',
      speed: 'Moyen',
      accuracy: 'Très bonne',
      description: 'Recommandé pour du contenu professionnel',
    },
    medium: {
      name: 'Medium',
      size: '1.5 GB',
      speed: 'Lent',
      accuracy: 'Excellente',
      description: 'Haute précision pour contenu technique',
    },
    large: {
      name: 'Large',
      size: '2.9 GB',
      speed: 'Très lent',
      accuracy: 'Maximum',
      description: 'Précision maximale, idéal pour transcriptions critiques',
    },
  };
};

export default {
  transcribeAudio,
  validateTranscriptionParams,
  estimateTranscriptionTime,
  formatDuration,
  getModelInfo,
  checkElectronEnvironment,
};
