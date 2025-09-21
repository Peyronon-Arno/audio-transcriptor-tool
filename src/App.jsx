import { AlertCircle, FileAudio, Settings } from 'lucide-react';
import { useState } from 'react';

// Composants
import AudioUpload from './components/AudioUpload';
import TranscriptionProgress from './components/TranscriptionProgress';
import TranscriptionResult from './components/TranscriptionResult';
// API
import { getModelInfo, transcribeAudio, validateTranscriptionParams } from './utils/whisperAPI';

const App = () => {
  // États principaux
  const [audioFile, setAudioFile] = useState(null);
  const [modelSize, setModelSize] = useState('base');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState(null);

  // États de progression avec timing
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('loading');
  const [processingTime, setProcessingTime] = useState(null);
  const [startTime, setStartTime] = useState(null);

  // Formats supportés
  const supportedFormats = ['.mp3', '.wav', '.m4a', '.flac', '.ogg', '.mp4', '.avi'];

  // Gestionnaire de sélection de fichier
  const handleFileSelect = (file) => {
    setAudioFile(file);
    setError(null);
    setTranscription('');
    setProgress(0);
  };

  // Gestionnaire de suppression de fichier
  const handleFileRemove = () => {
    setAudioFile(null);
    setError(null);
    setTranscription('');
    setProgress(0);
    setStartTime(null);
  };

  // Gestionnaire de changement de modèle
  const handleModelChange = (newModelSize) => {
    setModelSize(newModelSize);
  };

  // Démarrer la transcription
  const startTranscription = async () => {
    if (!audioFile) return;

    // Validation
    const validation = validateTranscriptionParams(audioFile, modelSize);
    if (!validation.isValid) {
      setError(validation.errors.join(', '));
      return;
    }

    setIsTranscribing(true);
    setError(null);
    setProgress(0);
    setProcessingTime(null);

    // Enregistrer le timestamp de début
    const transcriptionStartTime = Date.now();
    setStartTime(transcriptionStartTime);

    try {
      const result = await transcribeAudio(
        audioFile,
        modelSize,
        // Callback de progression
        (progressValue) => {
          setProgress(progressValue);
        },
        // Callback d'étape
        (step) => {
          setCurrentStep(step);
        },
      );

      if (result.success) {
        setTranscription(result.text);
        // Calculer le temps de traitement réel
        const actualProcessingTime = (Date.now() - transcriptionStartTime) / 1000;
        setProcessingTime(actualProcessingTime);
      } else {
        throw new Error(result.error || 'Erreur de transcription inconnue');
      }
    } catch (err) {
      console.error('Erreur de transcription:', err);
      setError(err.message);
      setCurrentStep('error');
    } finally {
      setIsTranscribing(false);
    }
  };

  // Nouvelle transcription
  const startNewTranscription = () => {
    setAudioFile(null);
    setTranscription('');
    setError(null);
    setProgress(0);
    setProcessingTime(null);
    setStartTime(null);
  };

  // Mise à jour de la transcription (après édition)
  const handleTranscriptionUpdate = (updatedText) => {
    setTranscription(updatedText);
  };

  // Gestionnaire de téléchargement
  const handleDownload = () => {
    if (!transcription || !audioFile) return;

    // Créer le contenu du fichier
    const content = `TRANSCRIPTION AUDIO
====================

Fichier: ${audioFile.name}
Modèle utilisé: ${modelSize.toUpperCase()}
Temps de traitement: ${processingTime ? Math.round(processingTime) : '?'}s
Date: ${new Date().toLocaleString('fr-FR')}

TEXTE TRANSCRIT:
${transcription}

---
Généré par Transcriptor Audio`;

    // Créer et télécharger le fichier
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcription_${audioFile.name.replace(/\.[^/.]+$/, '')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    console.log('Transcription téléchargée');
  };

  // Informations sur les modèles
  const modelInfo = getModelInfo();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <FileAudio className="mr-3 text-blue-600" size={32} />
                Transcriptor Audio
              </h1>
              <p className="text-gray-600 mt-2">
                Convertissez vos fichiers audio en texte avec Whisper AI
              </p>
            </div>

            {/* Actions header */}
            {transcription && (
              <button
                onClick={startNewTranscription}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Nouvelle transcription
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Configuration du modèle */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Settings className="mr-2 text-gray-600" size={20} />
            <h2 className="text-lg font-semibold">Configuration</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Sélection du modèle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Modèle Whisper</label>
              <select
                value={modelSize}
                onChange={(e) => handleModelChange(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={isTranscribing}
              >
                {Object.entries(modelInfo).map(([key, info]) => (
                  <option key={key} value={key}>
                    {info.name} ({info.size}) - {info.accuracy}
                  </option>
                ))}
              </select>
            </div>

            {/* Informations sur le traitement */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estimation</label>
              <div className="p-3 bg-gray-50 rounded-lg text-sm">
                <div className="space-y-1">
                  <div>
                    <span className="text-gray-600">Vitesse:</span>{' '}
                    <span>{modelInfo[modelSize]?.speed}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Précision:</span>{' '}
                    <span>{modelInfo[modelSize]?.accuracy}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Zone d'upload */}
        <AudioUpload
          audioFile={audioFile}
          onFileSelect={handleFileSelect}
          onFileRemove={handleFileRemove}
          isTranscribing={isTranscribing}
          supportedFormats={supportedFormats}
        />

        {/* Erreur globale */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="text-red-500 mr-3 flex-shrink-0" size={20} />
              <div>
                <h4 className="text-red-800 font-medium">Erreur</h4>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Bouton de démarrage */}
        {audioFile && !isTranscribing && !transcription && !error && (
          <div className="text-center">
            <button
              onClick={startTranscription}
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-lg shadow-md hover:shadow-lg"
            >
              Démarrer la transcription
            </button>
            <p className="text-sm text-gray-600 mt-2">
              Cela peut prendre plusieurs minutes selon la taille du fichier
            </p>
          </div>
        )}

        {/* Progression avec temps dynamique */}
        {isTranscribing && (
          <TranscriptionProgress
            progress={progress}
            modelSize={modelSize}
            fileName={audioFile?.name || ''}
            currentStep={currentStep}
            error={currentStep === 'error' ? error : null}
            startTime={startTime}
          />
        )}

        {/* Résultat */}
        {transcription && !isTranscribing && (
          <TranscriptionResult
            transcription={transcription}
            fileName={audioFile?.name || ''}
            modelUsed={modelSize}
            processingTime={processingTime}
            onTranscriptionUpdate={handleTranscriptionUpdate}
            onDownload={handleDownload}
            language="fr"
          />
        )}

        {/* Guide d'utilisation (affiché quand pas de fichier) */}
        {!audioFile && !isTranscribing && !transcription && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Comment utiliser Transcriptor</h3>

            {/* Statistiques/informations supplémentaires */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="font-medium text-gray-800 mb-2">Formats supportés</h4>
                  <p className="text-gray-600">MP3, WAV, M4A, FLAC, OGG, MP4, AVI (jusqu'à 2GB)</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800 mb-2">Technologies</h4>
                  <p className="text-gray-600">OpenAI Whisper • Précision IA • Traitement local</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
