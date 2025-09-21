import { AlertCircle, CheckCircle, Download, FileAudio, Loader, Play } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

const TranscriptorApp = () => {
  const [audioFile, setAudioFile] = useState(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [modelSize, setModelSize] = useState('base');

  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  // Formats audio supportés
  const supportedFormats = ['.mp3', '.wav', '.m4a', '.flac', '.ogg'];

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.add('border-blue-500', 'bg-blue-50');
    }
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current && !dropZoneRef.current.contains(e.relatedTarget)) {
      dropZoneRef.current.classList.remove('border-blue-500', 'bg-blue-50');
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dropZoneRef.current) {
        dropZoneRef.current.classList.remove('border-blue-500', 'bg-blue-50');
      }

      const files = Array.from(e.dataTransfer.files);
      const audioFile = files.find((file) =>
        supportedFormats.some((format) => file.name.toLowerCase().endsWith(format)),
      );

      if (audioFile) {
        setAudioFile(audioFile);
        setError(null);
        setTranscription('');
      } else {
        setError('Format non supporté. Utilisez : MP3, WAV, M4A, FLAC ou OGG');
      }
    },
    [supportedFormats],
  );

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAudioFile(file);
      setError(null);
      setTranscription('');
    }
  };

  const startTranscription = async () => {
    if (!audioFile) return;

    setIsTranscribing(true);
    setProgress(0);
    setError(null);

    try {
      // Simulation du processus de transcription
      // En réalité, tu appellerais ton script Python via l'API Electron

      // Simulation de progression
      for (let i = 0; i <= 100; i += 10) {
        setProgress(i);
        await new Promise((resolve) => setTimeout(resolve, 200));
      }

      // Simulation résultat (remplace par l'appel réel à Whisper)
      const mockTranscription = `Voici la transcription simulée de votre fichier audio "${audioFile.name}". 

Dans une vraie implémentation, ce texte proviendrait de Whisper après traitement de votre fichier audio. Le modèle "${modelSize}" aurait été utilisé pour analyser le contenu et convertir la parole en texte.

Cette démonstration montre l'interface utilisateur complète avec drag & drop, sélection de modèle, barre de progression et téléchargement du résultat.`;

      setTranscription(mockTranscription);
    } catch (err) {
      setError('Erreur lors de la transcription : ' + err.message);
    } finally {
      setIsTranscribing(false);
    }
  };

  const downloadTranscription = () => {
    const blob = new Blob([transcription], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcription-${audioFile.name.replace(/\.[^/.]+$/, '')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <FileAudio className="mr-3 text-blue-600" size={28} />
            Transcriptor Audio
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Convertissez vos fichiers audio en texte avec Whisper AI
          </p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Configuration */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Configuration</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Modèle Whisper</label>
              <select
                value={modelSize}
                onChange={(e) => setModelSize(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={isTranscribing}
              >
                <option value="tiny">Tiny (39 MB) - Ultra rapide</option>
                <option value="base">Base (142 MB) - Rapide</option>
                <option value="small">Small (466 MB) - Équilibré</option>
                <option value="medium">Medium (1.5 GB) - Précis</option>
                <option value="large">Large (2.9 GB) - Maximum précision</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Formats supportés
              </label>
              <div className="flex flex-wrap gap-2 pt-2">
                {supportedFormats.map((format) => (
                  <span
                    key={format}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                  >
                    {format.toUpperCase().substring(1)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Zone de drop */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileAudio size={48} className="mx-auto text-gray-400 mb-4" />

            {!audioFile ? (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Glissez votre fichier audio ici
                </h3>
                <p className="text-gray-500 mb-4">ou cliquez pour sélectionner un fichier</p>
                <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Choisir un fichier
                </button>
              </>
            ) : (
              <div className="text-left max-w-md mx-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900 truncate">{audioFile.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setAudioFile(null);
                      setTranscription('');
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </div>
                <div className="text-sm text-gray-600">
                  <div>Taille: {formatFileSize(audioFile.size)}</div>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept={supportedFormats.join(',')}
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        </div>

        {/* Erreur */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <AlertCircle className="text-red-500 mr-3" size={20} />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {/* Bouton de transcription */}
        {audioFile && !isTranscribing && !transcription && (
          <div className="text-center mb-6">
            <button
              onClick={startTranscription}
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium inline-flex items-center"
            >
              <Play className="mr-2" size={20} />
              Démarrer la transcription
            </button>
          </div>
        )}

        {/* Progression */}
        {isTranscribing && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900">Transcription en cours...</h3>
              <span className="text-sm text-gray-600">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Loader className="animate-spin mr-2" size={16} />
              Utilisation du modèle {modelSize}... Cela peut prendre plusieurs minutes.
            </div>
          </div>
        )}

        {/* Résultat */}
        {transcription && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-gray-900 flex items-center">
                <CheckCircle className="text-green-500 mr-2" size={20} />
                Transcription terminée
              </h3>
              <button
                onClick={downloadTranscription}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center"
              >
                <Download className="mr-2" size={16} />
                Télécharger
              </button>
            </div>

            <div className="border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto bg-gray-50">
              <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
                {transcription}
              </pre>
            </div>

            <div className="mt-4 text-sm text-gray-600">
              Longueur: {transcription.length} caractères • Modèle utilisé: {modelSize}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TranscriptorApp;
